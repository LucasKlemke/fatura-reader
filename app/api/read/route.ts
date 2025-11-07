import { openai } from '@ai-sdk/openai';
import { generateObject } from 'ai';
import { NextResponse } from 'next/server';
import { z } from 'zod';

// export const maxDuration = 30;

// Retry logic wrapper
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  stepName: string,
  maxRetries: number = 3
): Promise<T | null> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🔄 ${stepName} - Tentativa ${attempt}/${maxRetries}`);
      const result = await fn();
      console.log(`✅ ${stepName} - Sucesso!`);
      return result;
    } catch (error) {
      console.error(`❌ ${stepName} - Falhou (tentativa ${attempt}/${maxRetries}):`, error);

      if (attempt === maxRetries) {
        console.error(`🚫 ${stepName} - Todas as tentativas falharam`);
        return null;
      }

      // Exponential backoff: 1s, 2s, 4s
      const delayMs = Math.pow(2, attempt - 1) * 1000;
      console.log(`⏳ Aguardando ${delayMs}ms antes da próxima tentativa...`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  return null;
}

export async function POST(req: Request) {
  console.log('📄 Iniciando análise da fatura...');

  const formData = await req.formData();
  const file = formData.get('pdf-upload') as File;

  if (!file) {
    return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Track completed steps for partial results
  const completedSteps: string[] = [];
  let partialData: any = {};

  try {
    // ==================== ETAPA 1: INFORMAÇÕES BÁSICAS ====================
    console.log('📊 Etapa 1/8: Extraindo informações básicas...');
    const basicInfoResult = await retryWithBackoff(
      async () => generateObject({
        schema: z.object({
          period: z.string(),
          dueDate: z.string(),
          totalAmount: z.number(),
          creditLimit: z.number(),
          previousBalance: z.number(),
          minimumPayment: z.number(),
        }),
        model: openai('gpt-4o-mini'),
        messages: [{
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Extraia APENAS as informações básicas da fatura:
- Período (ex: "Outubro 2024")
- Data de vencimento
- Valor total
- Limite do cartão
- Saldo anterior
- Valor do pagamento mínimo

Seja preciso com os números.`,
            },
            { type: 'file', data: buffer, mediaType: 'application/pdf', filename: file.name },
          ],
        }],
      }),
      'Etapa 1: Informações Básicas'
    );

    if (!basicInfoResult) {
      throw new Error('Falha ao extrair informações básicas após 3 tentativas');
    }

    const basicInfo = basicInfoResult;
    partialData.basicInfo = basicInfo.object;
    completedSteps.push('basicInfo');

    // ==================== ETAPA 2: EXTRAIR TODAS AS TRANSAÇÕES ====================
    console.log('💳 Etapa 2/8: Extraindo transações por cartão...');
    const transactionsByCardResult = await retryWithBackoff(
      async () => generateObject({
        schema: z.object({
          cards: z.array(
            z.object({
              cardName: z.string().describe('Nome do cartão (ex: C6 Carbon Final 5618)'),
              cardType: z.string().describe('Tipo: principal, virtual, ou platinum'),
              transactions: z.array(
                z.object({
                  date: z.string(),
                  merchant: z.string(),
                  amount: z.number(),
                  isInstallment: z.boolean().optional(),
                  installmentInfo: z.string().optional(),
                })
              ),
              subtotal: z.number(),
            })
          ),
        }),
        model: openai('gpt-4o-mini'),
        messages: [{
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Liste TODAS as transações agrupadas por cartão.

Para cada cartão, extraia:
- Nome completo do cartão
- Tipo (principal/virtual/platinum)
- Todas as transações com: data, estabelecimento, valor
- Se é parcelamento (ex: "Parcela 2/5")
- Subtotal do cartão

Não omita nenhuma transação. Ignore linhas de estorno e pagamento.`,
            },
            { type: 'file', data: buffer, mediaType: 'application/pdf', filename: file.name },
          ],
        }],
      }),
      'Etapa 2: Transações por Cartão'
    );

    if (!transactionsByCardResult) {
      console.warn('⚠️ Etapa 2 falhou - continuando sem transações detalhadas');
      return NextResponse.json({
        ...partialData,
        error: 'Análise parcial: falha ao extrair transações',
        completedSteps,
      });
    }

    const transactionsByCard = transactionsByCardResult;
    partialData.transactionsByCard = transactionsByCard.object;
    completedSteps.push('transactions');

    // ==================== ETAPA 3: CATEGORIZAÇÃO INTELIGENTE ====================
    console.log('🏷️ Etapa 3/8: Categorizando transações...');

    const allTransactions = transactionsByCard.object.cards.flatMap(card =>
      card.transactions.map(t => ({
        ...t,
        cardName: card.cardName,
        cardType: card.cardType,
      }))
    );

    const categorizationResult = await retryWithBackoff(
      async () => generateObject({
        schema: z.object({
          categorizedTransactions: z.array(
            z.object({
              merchant: z.string(),
              amount: z.number(),
              date: z.string(),
              cardName: z.string(),
              category: z.enum([
                'Alimentação',
                'Transporte',
                'Assinaturas & Software',
                'Saúde & Bem-estar',
                'Lazer & Entretenimento',
                'Shopping & Compras',
                'Serviços',
                'Educação',
                'Casa & Manutenção',
                'Outros'
              ]),
              subcategory: z.string().optional().describe('Subcategoria mais específica'),
            })
          ),
        }),
        model: openai('gpt-4o-mini'),
        messages: [{
          role: 'user',
          content: `Categorize cada transação de forma inteligente:

${allTransactions.map(t => `${t.date} | ${t.merchant} | R$ ${t.amount} | ${t.cardName}`).join('\n')}

CATEGORIAS:
- Alimentação: restaurantes, delivery (iFood, Dominos), supermercados, padarias, cafés
- Transporte: Uber, 99, combustível, estacionamento, pedágios
- Assinaturas & Software: streaming, SaaS (OpenAI, Canva, Hostinger), cloud, APIs
- Saúde & Bem-estar: academia, farmácias, consultas
- Lazer & Entretenimento: bares, cinemas, jogos, eventos
- Shopping & Compras: roupas, eletrônicos, Apple, Amazon
- Serviços: manutenção, profissionais, pagamentos diversos
- Educação: cursos, livros, plataformas educacionais
- Casa & Manutenção: reparos, melhorias
- Outros: demais gastos

Seja específico na subcategoria (ex: "Delivery de Pizza", "Streaming de Vídeo").`,
        }],
      }),
      'Etapa 3: Categorização'
    );

    if (!categorizationResult) {
      console.warn('⚠️ Etapa 3 falhou - retornando dados parciais');
      return NextResponse.json({
        ...partialData,
        invoiceInfo: {
          ...basicInfo.object,
          totalTransactions: allTransactions.length,
        },
        error: 'Análise parcial: falha na categorização',
        completedSteps,
      });
    }

    const categorization = categorizationResult;
    partialData.categorization = categorization.object;
    completedSteps.push('categorization');

    // ==================== ETAPA 4: ANÁLISE TEMPORAL ====================
    console.log('📅 Etapa 4/8: Analisando padrões temporais...');

    const transactionsByDate = categorization.object.categorizedTransactions.reduce((acc, t) => {
      const date = t.date;
      if (!acc[date]) acc[date] = [];
      acc[date].push(t);
      return acc;
    }, {} as Record<string, typeof categorization.object.categorizedTransactions>);

    const temporalAnalysisResult = await retryWithBackoff(
      async () => generateObject({
        schema: z.object({
          weekdayVsWeekend: z.object({
            weekdayTotal: z.number(),
            weekdayCount: z.number(),
            weekendTotal: z.number(),
            weekendCount: z.number(),
            weekdayAverage: z.number(),
            weekendAverage: z.number(),
          }),
          peakSpendingDays: z.array(
            z.object({
              date: z.string(),
              total: z.number(),
              transactionCount: z.number(),
              mainCategories: z.array(z.string()),
            })
          ).max(5),
          spendingByWeek: z.array(
            z.object({
              weekNumber: z.number(),
              total: z.number(),
              averagePerDay: z.number(),
            })
          ),
          dailyAverageSpending: z.number(),
        }),
        model: openai('gpt-4o-mini'),
        messages: [{
          role: 'user',
          content: `Analise os padrões temporais de gastos:

${Object.entries(transactionsByDate).map(([date, txs]) =>
  `${date}: ${txs.length} transações = R$ ${txs.reduce((sum, t) => sum + t.amount, 0).toFixed(2)}`
).join('\n')}

Calcule:
1. Total e média de gastos em dias úteis vs finais de semana
2. Top 5 dias com mais gastos (com total e categorias principais)
3. Gastos por semana do mês
4. Média diária de gastos

Outubro 2025:
- Semana 1: 01-05 out
- Semana 2: 06-12 out
- Semana 3: 13-19 out
- Semana 4: 20-26 out
- Semana 5: 27-31 out`,
        }],
      }),
      'Etapa 4: Análise Temporal'
    );

    const temporalAnalysis = temporalAnalysisResult || {
      object: {
        weekdayVsWeekend: {
          weekdayTotal: 0,
          weekdayCount: 0,
          weekendTotal: 0,
          weekendCount: 0,
          weekdayAverage: 0,
          weekendAverage: 0,
        },
        peakSpendingDays: [],
        spendingByWeek: [],
        dailyAverageSpending: 0,
      }
    };

    if (temporalAnalysisResult) {
      partialData.temporalAnalysis = temporalAnalysis.object;
      completedSteps.push('temporalAnalysis');
    }

    // ==================== ETAPA 5: ESTATÍSTICAS POR CATEGORIA ====================
    console.log('📈 Etapa 5/8: Calculando estatísticas por categoria...');

    const categoryStats: Record<string, {
      transactions: typeof categorization.object.categorizedTransactions;
      total: number;
      count: number;
      merchants: Set<string>;
      subcategories: Record<string, number>;
    }> = {};

    categorization.object.categorizedTransactions.forEach(t => {
      if (!categoryStats[t.category]) {
        categoryStats[t.category] = {
          transactions: [],
          total: 0,
          count: 0,
          merchants: new Set(),
          subcategories: {},
        };
      }
      categoryStats[t.category].transactions.push(t);
      categoryStats[t.category].total += t.amount;
      categoryStats[t.category].count += 1;
      categoryStats[t.category].merchants.add(t.merchant);
      if (t.subcategory) {
        categoryStats[t.category].subcategories[t.subcategory] =
          (categoryStats[t.category].subcategories[t.subcategory] || 0) + t.amount;
      }
    });

    const categories = Object.entries(categoryStats)
      .map(([name, stats]) => ({
        name,
        amount: Math.round(stats.total * 100) / 100,
        percentage: Math.round((stats.total / basicInfo.object.totalAmount) * 10000) / 100,
        transactionCount: stats.count,
        averageTransaction: Math.round((stats.total / stats.count) * 100) / 100,
        topMerchants: Array.from(stats.merchants).slice(0, 3),
        subcategories: Object.entries(stats.subcategories)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .map(([sub, amount]) => ({
            name: sub,
            amount: Math.round(amount * 100) / 100,
          })),
        transactions: stats.transactions.sort((a, b) => b.amount - a.amount),
      }))
      .sort((a, b) => b.amount - a.amount);

    partialData.categories = categories;
    completedSteps.push('categoryStats');

    // ==================== ETAPA 6: IDENTIFICAR ASSINATURAS ====================
    console.log('🔄 Etapa 6/8: Identificando assinaturas recorrentes...');

    const subscriptionAnalysisResult = await retryWithBackoff(
      async () => generateObject({
        schema: z.object({
          subscriptions: z.array(
            z.object({
              name: z.string(),
              amount: z.number(),
              category: z.string(),
              frequency: z.string(),
              provider: z.string(),
              annualCost: z.number().describe('Custo anual estimado'),
            })
          ),
          totalMonthlySubscriptions: z.number(),
          totalAnnualSubscriptions: z.number(),
        }),
        model: openai('gpt-4o-mini'),
        messages: [{
          role: 'user',
          content: `Identifique todas as assinaturas e serviços recorrentes:

${categorization.object.categorizedTransactions
  .filter(t => t.category === 'Assinaturas & Software' ||
               t.merchant.includes('NETFLIX') ||
               t.merchant.includes('SPOTIFY') ||
               t.merchant.includes('PRIME') ||
               t.merchant.includes('YOUTUBE') ||
               t.merchant.includes('OPENAI') ||
               t.merchant.includes('CLAUDE') ||
               t.merchant.includes('CANVA') ||
               t.merchant.includes('HOSTINGER') ||
               t.merchant.includes('MICROSOFT') ||
               t.merchant.includes('APPLE') ||
               t.merchant.includes('GOOGLE') ||
               t.merchant.includes('ACADEMIA'))
  .map(t => `${t.merchant} - R$ ${t.amount}`)
  .join('\n')}

Para cada assinatura:
- Nome claro do serviço
- Valor mensal
- Categoria
- Frequência (mensal/anual)
- Provider
- Custo anual estimado (valor × 12 ou valor se já for anual)

Calcule o total mensal e anual de assinaturas.`,
        }],
      }),
      'Etapa 6: Identificar Assinaturas'
    );

    const subscriptionAnalysis = subscriptionAnalysisResult || {
      object: {
        subscriptions: [],
        totalMonthlySubscriptions: 0,
        totalAnnualSubscriptions: 0,
      }
    };

    if (subscriptionAnalysisResult) {
      partialData.subscriptionAnalysis = subscriptionAnalysis.object;
      completedSteps.push('subscriptions');
    }

    // ==================== ETAPA 7: INSIGHTS E RECOMENDAÇÕES ====================
    console.log('💡 Etapa 7/8: Gerando insights e recomendações...');

    const insightsResult = await retryWithBackoff(
      async () => generateObject({
        schema: z.object({
          executiveSummary: z.string().describe('Resumo executivo em 3-4 frases'),
          strengths: z.array(z.string()).max(3).describe('Pontos positivos na gestão financeira'),
          concerns: z.array(z.string()).max(3).describe('Pontos de atenção'),
          spendingPatterns: z.array(
            z.object({
              pattern: z.string().optional(),
              impact: z.string(),
              recommendation: z.string(),
            })
          ).max(5),
          quickWins: z.array(
            z.object({
              action: z.string(),
              estimatedSaving: z.number(),
              difficulty: z.enum(['Fácil', 'Médio', 'Difícil']),
              priority: z.enum(['Alta', 'Média', 'Baixa']),
            })
          ).max(5),
          budgetSuggestions: z.array(
            z.object({
              category: z.string(),
              currentSpending: z.number(),
              suggestedBudget: z.number(),
              potentialSaving: z.number(),
              tips: z.array(z.string()),
            })
          ),
          totalPotentialSavings: z.number(),
          financialHealthScore: z.number().min(0).max(100),
        }),
        model: openai('gpt-4o-mini'),
        messages: [{
          role: 'user',
          content: `Analise esta fatura e forneça insights acionáveis:

**INFORMAÇÕES GERAIS:**
- Total: R$ ${basicInfo.object.totalAmount}
- Limite: R$ ${basicInfo.object.creditLimit}
- Utilização: ${((basicInfo.object.totalAmount / basicInfo.object.creditLimit) * 100).toFixed(1)}%
- Transações: ${categorization.object.categorizedTransactions.length}

**TOP 5 CATEGORIAS:**
${categories.slice(0, 5).map(c =>
  `- ${c.name}: R$ ${c.amount} (${c.percentage}%) - ${c.transactionCount} transações`
).join('\n')}

**ASSINATURAS (${subscriptionAnalysis.object.subscriptions.length}):**
${subscriptionAnalysis.object.subscriptions.map(s =>
  `- ${s.name}: R$ ${s.amount}/mês (R$ ${s.annualCost}/ano)`
).join('\n')}
Total em assinaturas: R$ ${subscriptionAnalysis.object.totalMonthlySubscriptions}/mês

**PADRÃO TEMPORAL:**
- Dias úteis: R$ ${temporalAnalysis.object.weekdayVsWeekend.weekdayTotal} (média: R$ ${temporalAnalysis.object.weekdayVsWeekend.weekdayAverage}/dia)
- Finais de semana: R$ ${temporalAnalysis.object.weekdayVsWeekend.weekendTotal} (média: R$ ${temporalAnalysis.object.weekdayVsWeekend.weekendAverage}/dia)
- Média diária: R$ ${temporalAnalysis.object.dailyAverageSpending}

**MAIORES GASTOS:**
${categorization.object.categorizedTransactions
  .sort((a, b) => b.amount - a.amount)
  .slice(0, 10)
  .map(t => `- ${t.merchant}: R$ ${t.amount} (${t.category})`)
  .join('\n')}

Forneça:
1. **Resumo executivo**: Visão geral do padrão de gastos em 3-4 frases
2. **Pontos positivos**: 3 aspectos bons da gestão financeira
3. **Pontos de atenção**: 3 alertas ou preocupações
4. **Padrões de gastos**: 5 padrões identificados com impacto e recomendação
5. **Quick wins**: 5 ações rápidas para economizar (com valor estimado, dificuldade e prioridade)
6. **Sugestões de orçamento**: Para cada categoria relevante, sugira um orçamento ideal e dicas práticas
7. **Economia potencial total**: Soma de todas as economias possíveis
8. **Score de saúde financeira**: 0-100 baseado em: utilização do limite, diversificação de gastos, gastos essenciais vs supérfluos, controle de assinaturas

Seja ESPECÍFICO, PRÁTICO e DATA-DRIVEN. Foque em ações concretas.`,
        }],
      }),
      'Etapa 7: Insights e Recomendações'
    );

    const insights = insightsResult || {
      object: {
        executiveSummary: 'Análise parcial disponível. Alguns insights podem estar incompletos.',
        strengths: [],
        concerns: ['Análise de insights incompleta'],
        spendingPatterns: [],
        quickWins: [],
        budgetSuggestions: [],
        totalPotentialSavings: 0,
        financialHealthScore: 50,
      }
    };

    if (insightsResult) {
      partialData.insights = insights.object;
      completedSteps.push('insights');
    }

    // ==================== ETAPA 8: ANÁLISE POR CARTÃO ====================
    console.log('💳 Etapa 8/8: Analisando distribuição por cartão...');

    const cardAnalysis = transactionsByCard.object.cards.map(card => {
      const cardTransactions = categorization.object.categorizedTransactions
        .filter(t => t.cardName === card.cardName);

      const cardCategoryStats: Record<string, number> = {};
      cardTransactions.forEach(t => {
        cardCategoryStats[t.category] = (cardCategoryStats[t.category] || 0) + t.amount;
      });

      return {
        cardName: card.cardName,
        cardType: card.cardType,
        total: card.subtotal,
        percentage: Math.round((card.subtotal / basicInfo.object.totalAmount) * 10000) / 100,
        transactionCount: cardTransactions.length,
        averageTransaction: Math.round((card.subtotal / cardTransactions.length) * 100) / 100,
        topCategories: Object.entries(cardCategoryStats)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .map(([cat, amount]) => ({
            category: cat,
            amount: Math.round(amount * 100) / 100,
            percentage: Math.round((amount / card.subtotal) * 10000) / 100,
          })),
        transactions: cardTransactions.sort((a, b) => b.amount - a.amount),
      };
    }).sort((a, b) => b.total - a.total);

    completedSteps.push('cardAnalysis');

    // ==================== RESPOSTA FINAL ====================
    const finalResponse = {
      invoiceInfo: {
        ...basicInfo.object,
        period: basicInfo.object.period,
        dueDate: basicInfo.object.dueDate,
        totalAmount: basicInfo.object.totalAmount,
        creditLimit: basicInfo.object.creditLimit,
        creditUtilization: Math.round((basicInfo.object.totalAmount / basicInfo.object.creditLimit) * 10000) / 100,
        previousBalance: basicInfo.object.previousBalance,
        minimumPayment: basicInfo.object.minimumPayment,
        totalTransactions: categorization.object.categorizedTransactions.length,
      },

      categories: categories.map(cat => ({
        ...cat,
        transactionsList: cat.transactions.slice(0, 10), // Top 10 por categoria
      })),

      cardAnalysis,

      temporalAnalysis: {
        ...temporalAnalysis.object,
        summary: `Média diária de R$ ${temporalAnalysis.object.dailyAverageSpending.toFixed(2)}. ` +
                 `Gastos maiores em ${temporalAnalysis.object.weekdayVsWeekend.weekdayAverage > temporalAnalysis.object.weekdayVsWeekend.weekendAverage ? 'dias úteis' : 'finais de semana'}.`,
      },

      subscriptions: {
        list: subscriptionAnalysis.object.subscriptions,
        monthlyTotal: subscriptionAnalysis.object.totalMonthlySubscriptions,
        annualTotal: subscriptionAnalysis.object.totalAnnualSubscriptions,
        percentageOfIncome: Math.round((subscriptionAnalysis.object.totalMonthlySubscriptions / basicInfo.object.totalAmount) * 10000) / 100,
      },

      topTransactions: categorization.object.categorizedTransactions
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 15)
        .map(t => ({
          merchant: t.merchant,
          amount: t.amount,
          date: t.date,
          category: t.category,
          subcategory: t.subcategory,
          cardName: t.cardName,
        })),

      insights: {
        executiveSummary: insights.object.executiveSummary,
        financialHealthScore: insights.object.financialHealthScore,
        strengths: insights.object.strengths,
        concerns: insights.object.concerns,
        spendingPatterns: insights.object.spendingPatterns,
        quickWins: insights.object.quickWins.sort((a, b) => {
          const priorityOrder = { 'Alta': 0, 'Média': 1, 'Baixa': 2 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }),
        budgetSuggestions: insights.object.budgetSuggestions,
        totalPotentialSavings: insights.object.totalPotentialSavings,
      },

      // Transações completas por categoria para análise detalhada
      transactionsByCategory: categories.reduce((acc, cat) => {
        acc[cat.name] = cat.transactions;
        return acc;
      }, {} as Record<string, any[]>),

      // Metadata about completed steps
      completedSteps,
      isPartial: completedSteps.length < 8,
    };

    console.log('✅ Análise concluída com sucesso!');
    console.log(`📊 ${finalResponse.invoiceInfo.totalTransactions} transações processadas`);
    console.log(`🏷️ ${categories.length} categorias identificadas`);
    console.log(`💳 ${cardAnalysis.length} cartões analisados`);
    console.log(`🔄 ${subscriptionAnalysis.object.subscriptions.length} assinaturas encontradas`);
    console.log(`💰 Economia potencial: R$ ${insights.object.totalPotentialSavings}`);
    console.log(`✓ Etapas concluídas: ${completedSteps.join(', ')}`);

    return NextResponse.json(finalResponse);

  } catch (error) {
    console.error('❌ Erro ao processar PDF:', error);

    // Try to return partial data if any steps completed
    if (completedSteps.length > 0) {
      console.log(`⚠️ Retornando dados parciais. Etapas concluídas: ${completedSteps.join(', ')}`);
      return NextResponse.json({
        ...partialData,
        error: 'Análise parcialmente concluída devido a erro',
        errorMessage: error instanceof Error ? error.message : 'Erro desconhecido',
        completedSteps,
        isPartial: true,
      }, { status: 206 }); // 206 Partial Content
    }

    return NextResponse.json(
      {
        error: 'Erro ao processar o PDF. Tente novamente.',
        errorMessage: error instanceof Error ? error.message : 'Erro desconhecido',
        completedSteps: [],
      },
      { status: 500 }
    );
  }
}
