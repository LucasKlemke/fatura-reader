'use client';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

import { 
  TrendingUp, TrendingDown, AlertCircle, CheckCircle2, 
  CreditCard, Calendar, DollarSign, Target, 
  Zap, ChevronRight, Activity, Wallet, Repeat
} from "lucide-react";
import { useState } from "react";

export type AnalysisResult = {
  invoiceInfo: {
    period: string;
    dueDate?: string;
    totalAmount: number;
    creditLimit?: number;
    creditUtilization?: number;
    previousBalance?: number;
    minimumPayment?: number;
    totalTransactions: number;
  };

  // Metadata for partial results
  completedSteps?: string[];
  isPartial?: boolean;
  error?: string;
  errorMessage?: string;
  
  categories: Array<{
    name: string;
    amount: number;
    percentage: number;
    transactionCount: number;
    averageTransaction: number;
    topMerchants?: string[];
    subcategories?: Array<{
      name: string;
      amount: number;
    }>;
    transactions: Array<{
      merchant: string;
      amount: number;
      date: string;
      category: string;
      subcategory?: string;
      cardName: string;
    }>;
  }>;
  
  cardAnalysis: Array<{
    cardName: string;
    cardType: string;
    total: number;
    percentage: number;
    transactionCount: number;
    averageTransaction: number;
    topCategories: Array<{
      category: string;
      amount: number;
      percentage: number;
    }>;
  }>;
  
  temporalAnalysis: {
    weekdayVsWeekend: {
      weekdayTotal: number;
      weekdayCount: number;
      weekendTotal: number;
      weekendCount: number;
      weekdayAverage: number;
      weekendAverage: number;
    };
    peakSpendingDays: Array<{
      date: string;
      total: number;
      transactionCount: number;
      mainCategories: string[];
    }>;
    spendingByWeek: Array<{
      weekNumber: number;
      total: number;
      averagePerDay: number;
    }>;
    dailyAverageSpending: number;
    summary: string;
  };
  
  subscriptions: {
    list: Array<{
      name: string;
      amount: number;
      category: string;
      frequency: string;
      provider: string;
      annualCost: number;
    }>;
    monthlyTotal: number;
    annualTotal: number;
    percentageOfIncome: number;
  };
  
  topTransactions: Array<{
    merchant: string;
    amount: number;
    date?: string;
    category: string;
    subcategory?: string;
    cardName: string;
  }>;
  
  insights: {
    executiveSummary: string;
    financialHealthScore: number;
    strengths: string[];
    concerns: string[];
    spendingPatterns: Array<{
      pattern: string;
      impact: string;
      recommendation: string;
    }>;
    quickWins: Array<{
      action: string;
      estimatedSaving: number;
      difficulty: 'Fácil' | 'Médio' | 'Difícil';
      priority: 'Alta' | 'Média' | 'Baixa';
    }>;
    budgetSuggestions: Array<{
      category: string;
      currentSpending: number;
      suggestedBudget: number;
      potentialSaving: number;
      tips: string[];
    }>;
    totalPotentialSavings: number;
  };
};

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#84cc16'];

export default function Home() {
  const [result, setResult] = useState<AnalysisResult | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
            Análise Inteligente de Fatura
          </h1>
          <p className="text-muted-foreground text-lg">
            Insights data-driven para melhorar sua gestão financeira
          </p>
        </div>
        
        <Form onResult={setResult} />
        {result && <ResultDisplay result={result} />}
      </div>
    </div>
  );
}

const Form = ({ onResult }: { onResult: (result: AnalysisResult) => void }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<string>('');
  const [progress, setProgress] = useState(0);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    setIsLoading(true);
    setProgress(0);
    setCurrentStep('Enviando fatura...');
    e.preventDefault();

    try {
      const formData = new FormData(e.target as HTMLFormElement);

      // Simulate progress tracking (since we can't get real-time updates from the API)
      const progressSteps = [
        { step: 'Extraindo informações básicas...', progress: 12 },
        { step: 'Identificando transações...', progress: 25 },
        { step: 'Categorizando gastos...', progress: 37 },
        { step: 'Analisando padrões temporais...', progress: 50 },
        { step: 'Calculando estatísticas...', progress: 62 },
        { step: 'Identificando assinaturas...', progress: 75 },
        { step: 'Gerando insights...', progress: 87 },
        { step: 'Finalizando análise...', progress: 95 },
      ];

      let stepIndex = 0;
      const progressInterval = setInterval(() => {
        if (stepIndex < progressSteps.length) {
          setCurrentStep(progressSteps[stepIndex].step);
          setProgress(progressSteps[stepIndex].progress);
          stepIndex++;
        }
      }, 3000); // Update every 3 seconds

      const response = await fetch('/api/read', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setProgress(100);
      setCurrentStep('Análise concluída!');

      const data = await response.json();
      onResult(data);
    } catch (error) {
      console.error("Erro ao enviar fatura:", error);
      setCurrentStep('Erro ao processar');
    } finally {
      setTimeout(() => {
        setIsLoading(false);
        setProgress(0);
        setCurrentStep('');
      }, 1000);
    }
  }

  return (
    <Card className="mb-8 shadow-xl border-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="w-5 h-5" />
          Upload da Fatura
        </CardTitle>
        <CardDescription>
          Envie sua fatura em PDF para análise completa
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="pdf-upload">Arquivo PDF</Label>
            <Input
              type="file"
              id="pdf-upload"
              name="pdf-upload"
              accept="application/pdf"
              required
              className="cursor-pointer"
              disabled={isLoading}
            />
          </div>

          {isLoading && (
            <div className="space-y-3 p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{currentStep}</span>
                <span className="text-muted-foreground">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Cada etapa pode ser tentada até 3 vezes em caso de falha
              </p>
            </div>
          )}

          <Button type="submit" disabled={isLoading} className="w-full" size="lg">
            {isLoading ? (
              <>
                <Activity className="mr-2 h-4 w-4 animate-spin" />
                {currentStep || 'Analisando fatura...'}
              </>
            ) : (
              <>
                <Zap className="mr-2 h-4 w-4" />
                Analisar Fatura
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

const ResultDisplay = ({ result }: { result: AnalysisResult }) => {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPriorityColor = (priority: string) => {
    if (priority === 'Alta') return 'destructive';
    if (priority === 'Média') return 'default';
    return 'secondary';
  };

  const getDifficultyColor = (difficulty: string) => {
    if (difficulty === 'Fácil') return 'bg-green-100 text-green-800';
    if (difficulty === 'Médio') return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <div className="space-y-6">
      {/* Partial Results Warning */}
      {result.isPartial && (
        <Alert variant="destructive" className="border-2 border-orange-500">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="text-lg font-bold">Análise Parcial</AlertTitle>
          <AlertDescription className="text-base mt-2">
            {result.error || 'Algumas etapas da análise falharam após várias tentativas.'}
            {result.errorMessage && <div className="mt-2 text-sm">Detalhes: {result.errorMessage}</div>}
            {result.completedSteps && (
              <div className="mt-3">
                <p className="font-semibold">Etapas concluídas:</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {result.completedSteps.map((step, idx) => (
                    <Badge key={idx} variant="secondary" className="bg-green-100 text-green-800">
                      {step}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Header com Score e Info Básica */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Financial Health Score */}
        <Card className="md:col-span-1 shadow-lg border-2 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Score de Saúde Financeira</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center">
              <div className="relative w-32 h-32">
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-muted"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 56}`}
                    strokeDashoffset={`${2 * Math.PI * 56 * (1 - result.insights.financialHealthScore / 100)}`}
                    className={getHealthColor(result.insights.financialHealthScore)}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={`text-4xl font-bold ${getHealthColor(result.insights.financialHealthScore)}`}>
                    {result.insights.financialHealthScore}
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-4 text-center">
                {result.insights.financialHealthScore >= 80 ? 'Excelente!' :
                 result.insights.financialHealthScore >= 60 ? 'Bom, mas pode melhorar' :
                 'Atenção necessária'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Overview */}
        <Card className="md:col-span-2 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="w-5 h-5" />
              Visão Geral da Fatura
            </CardTitle>
            <CardDescription>{result.invoiceInfo.period}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Valor Total</p>
                <p className="text-2xl font-bold text-primary">{formatCurrency(result.invoiceInfo.totalAmount)}</p>
              </div>
              {result.invoiceInfo.creditLimit && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Limite</p>
                  <p className="text-lg font-semibold">{formatCurrency(result.invoiceInfo.creditLimit)}</p>
                  {result.invoiceInfo.creditUtilization && (
                    <Progress value={result.invoiceInfo.creditUtilization} className="mt-2 h-2" />
                  )}
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-1">Transações</p>
                <p className="text-2xl font-bold">{result.invoiceInfo.totalTransactions}</p>
              </div>
              {result.invoiceInfo.dueDate && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Vencimento</p>
                  <p className="text-lg font-semibold flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    {result.invoiceInfo.dueDate}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Executive Summary */}
      <Alert className="border-2 border-primary/20 shadow-lg">
        <Activity className="h-5 w-5" />
        <AlertTitle className="text-lg font-bold">Resumo Executivo</AlertTitle>
        <AlertDescription className="text-base mt-2">
          {result.insights.executiveSummary}
        </AlertDescription>
      </Alert>

      {/* Quick Wins */}
      <Card className="shadow-lg border-2 border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            Quick Wins - Economize Agora
          </CardTitle>
          <CardDescription>
            Ações rápidas para economizar <span className="font-bold text-green-600">
              {formatCurrency(result.insights.totalPotentialSavings)}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {result.insights.quickWins.map((win, idx) => (
              <div key={idx} className="flex items-start gap-4 p-4 bg-secondary/50 rounded-lg hover:bg-secondary transition-colors">
                <div className="flex-1">
                  <div className="flex items-start gap-2 mb-2">
                    <Badge variant={getPriorityColor(win.priority)} className="mt-1">
                      {win.priority}
                    </Badge>
                    <Badge className={getDifficultyColor(win.difficulty)}>
                      {win.difficulty}
                    </Badge>
                  </div>
                  <p className="font-medium mb-1">{win.action}</p>
                  <p className="text-sm text-green-600 font-semibold">
                    💰 Economia estimada: {formatCurrency(win.estimatedSaving)}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-1" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabs com Análises Detalhadas */}
      <Tabs defaultValue="categories" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto">
          <TabsTrigger value="categories" className="text-xs md:text-sm">Categorias</TabsTrigger>
          <TabsTrigger value="cards" className="text-xs md:text-sm">Por Cartão</TabsTrigger>
          <TabsTrigger value="temporal" className="text-xs md:text-sm">Temporal</TabsTrigger>
          <TabsTrigger value="subscriptions" className="text-xs md:text-sm">Assinaturas</TabsTrigger>
          <TabsTrigger value="insights" className="text-xs md:text-sm">Insights</TabsTrigger>
        </TabsList>

        {/* Tab: Categories */}
        <TabsContent value="categories" className="space-y-6">
          {result.categories && result.categories.length > 0 ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Gráfico de Pizza */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>Distribuição por Categoria</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={result.categories}
                          dataKey="amount"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label={(entry) => `${entry.name}: ${entry.percentage.toFixed(1)}%`}
                        >
                          {result.categories.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Gráfico de Barras */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle>Gastos por Categoria</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={result.categories.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                        <Bar dataKey="amount" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Lista Detalhada de Categorias */}
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Detalhamento por Categoria</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[600px] pr-4">
                    <div className="space-y-6">
                      {result.categories.map((cat, idx) => (
                    <div key={idx} className="border-b pb-6 last:border-b-0">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-xl font-bold">{cat.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {cat.transactionCount} transações · Média: {formatCurrency(cat.averageTransaction)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-primary">{formatCurrency(cat.amount)}</p>
                          <Badge variant="secondary">{cat.percentage.toFixed(1)}%</Badge>
                        </div>
                      </div>
                      
                      <Progress value={cat.percentage} className="h-3 mb-3" />
                      
                      {cat.subcategories && cat.subcategories.length > 0 && (
                        <div className="mb-3">
                          <p className="text-sm font-medium mb-2">Subcategorias:</p>
                          <div className="flex flex-wrap gap-2">
                            {cat.subcategories.map((sub, subIdx) => (
                              <Badge key={subIdx} variant="outline">
                                {sub.name}: {formatCurrency(sub.amount)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {cat.topMerchants && cat.topMerchants.length > 0 && (
                        <div className="mb-3">
                          <p className="text-sm font-medium mb-2">Top Estabelecimentos:</p>
                          <div className="flex flex-wrap gap-2">
                            {cat.topMerchants.map((merchant, mIdx) => (
                              <Badge key={mIdx} variant="secondary">{merchant}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {cat.transactions && cat.transactions.length > 0 && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-sm font-medium hover:text-primary">
                            Ver todas as transações ({cat.transactions.length})
                          </summary>
                          <div className="mt-3 space-y-2 pl-4">
                            {cat.transactions.slice(0, 10).map((tx, txIdx) => (
                              <div key={txIdx} className="flex justify-between items-center text-sm p-2 bg-secondary/30 rounded">
                                <div>
                                  <p className="font-medium">{tx.merchant}</p>
                                  <p className="text-xs text-muted-foreground">{tx.date} · {tx.cardName}</p>
                                </div>
                                <span className="font-semibold">{formatCurrency(tx.amount)}</span>
                              </div>
                            ))}
                            {cat.transactions.length > 10 && (
                              <p className="text-xs text-muted-foreground text-center pt-2">
                                + {cat.transactions.length - 10} transações adicionais
                              </p>
                            )}
                          </div>
                        </details>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Dados de categorias não disponíveis. A análise pode ter falhado nesta etapa.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* Tab: Cards */}
        <TabsContent value="cards" className="space-y-6">
          {result.cardAnalysis && result.cardAnalysis.length > 0 ? (
            <>
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Gastos por Cartão</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={result.cardAnalysis}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="cardName" angle={-45} textAnchor="end" height={120} fontSize={11} />
                      <YAxis fontSize={12} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Bar dataKey="total" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {result.cardAnalysis.map((card, idx) => (
              <Card key={idx} className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <CreditCard className="w-5 h-5" />
                      {card.cardName}
                    </span>
                    <Badge>{card.cardType}</Badge>
                  </CardTitle>
                  <CardDescription>
                    {card.transactionCount} transações · Média: {formatCurrency(card.averageTransaction)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <p className="text-3xl font-bold text-primary">{formatCurrency(card.total)}</p>
                      <p className="text-sm text-muted-foreground">{card.percentage.toFixed(1)}% do total</p>
                    </div>
                    
                    <Separator />
                    
                    <div>
                      <p className="font-medium mb-3">Top Categorias:</p>
                      {card.topCategories.map((cat, catIdx) => (
                        <div key={catIdx} className="mb-3">
                          <div className="flex justify-between text-sm mb-1">
                            <span>{cat.category}</span>
                            <span className="font-semibold">{formatCurrency(cat.amount)}</span>
                          </div>
                          <Progress value={cat.percentage} className="h-2" />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
                ))}
              </div>
            </>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Dados de cartões não disponíveis. A análise pode ter falhado nesta etapa.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* Tab: Temporal */}
        <TabsContent value="temporal" className="space-y-6">
          {result.temporalAnalysis ? (
            <>
              {result.temporalAnalysis.summary && (
                <Alert>
                  <Activity className="h-4 w-4" />
                  <AlertDescription>{result.temporalAnalysis.summary}</AlertDescription>
                </Alert>
              )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">Dias Úteis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-blue-600">
                  {formatCurrency(result.temporalAnalysis.weekdayVsWeekend.weekdayTotal)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  {result.temporalAnalysis.weekdayVsWeekend.weekdayCount} transações
                </p>
                <p className="text-sm text-muted-foreground">
                  Média: {formatCurrency(result.temporalAnalysis.weekdayVsWeekend.weekdayAverage)}/dia
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">Finais de Semana</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-purple-600">
                  {formatCurrency(result.temporalAnalysis.weekdayVsWeekend.weekendTotal)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  {result.temporalAnalysis.weekdayVsWeekend.weekendCount} transações
                </p>
                <p className="text-sm text-muted-foreground">
                  Média: {formatCurrency(result.temporalAnalysis.weekdayVsWeekend.weekendAverage)}/dia
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-base">Média Diária</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-green-600">
                  {formatCurrency(result.temporalAnalysis.dailyAverageSpending)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Por dia do mês
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Gastos por Semana</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={result.temporalAnalysis.spendingByWeek}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="weekNumber" label={{ value: 'Semana', position: 'insideBottom', offset: -5 }} />
                  <YAxis />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                  <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} name="Total" />
                  <Line type="monotone" dataKey="averagePerDay" stroke="#10b981" strokeWidth={2} name="Média/dia" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Dias com Maiores Gastos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {result.temporalAnalysis.peakSpendingDays.map((day, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-secondary/50 rounded-lg">
                        <div className="flex-1">
                          <p className="font-bold text-lg">{day.date}</p>
                          <p className="text-sm text-muted-foreground">
                            {day.transactionCount} transações · {day.mainCategories.join(', ')}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-primary">{formatCurrency(day.total)}</p>
                          <Badge variant={idx === 0 ? 'destructive' : 'secondary'}>
                            {idx === 0 ? 'Pico' : `#${idx + 1}`}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Dados de análise temporal não disponíveis. A análise pode ter falhado nesta etapa.
              </AlertDescription>
            </Alert>
          )}
        </TabsContent>

        {/* Tab: Subscriptions */}
        <TabsContent value="subscriptions" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="shadow-lg border-2 border-purple-200">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Repeat className="w-4 h-4" />
                  Total Mensal
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-purple-600">
                  {formatCurrency(result.subscriptions.monthlyTotal)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  {result.subscriptions.percentageOfIncome.toFixed(1)}% da fatura
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-purple-200">
              <CardHeader>
                <CardTitle className="text-base">Total Anual</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-purple-600">
                  {formatCurrency(result.subscriptions.annualTotal)}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Projeção de 12 meses
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-purple-200">
              <CardHeader>
                <CardTitle className="text-base">Quantidade</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-purple-600">
                  {result.subscriptions.list.length}
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Assinaturas ativas
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Todas as Assinaturas</CardTitle>
              <CardDescription>Serviços recorrentes identificados</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.subscriptions.list.map((sub, idx) => (
                  <div key={idx} className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border-2 border-purple-100">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <p className="font-bold text-lg">{sub.name}</p>
                        <p className="text-sm text-muted-foreground">{sub.provider}</p>
                      </div>
                      <Badge>{sub.frequency}</Badge>
                    </div>
                    <Separator className="my-3" />
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm text-muted-foreground">Mensal</p>
                        <p className="text-xl font-bold text-purple-600">{formatCurrency(sub.amount)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Anual</p>
                        <p className="text-lg font-semibold">{formatCurrency(sub.annualCost)}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="mt-3">{sub.category}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Insights */}
        <TabsContent value="insights" className="space-y-6">
          {/* Strengths & Concerns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="shadow-lg border-2 border-green-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="w-5 h-5" />
                  Pontos Positivos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {result.insights.strengths.map((strength, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="shadow-lg border-2 border-orange-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-600">
                  <AlertCircle className="w-5 h-5" />
                  Pontos de Atenção
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {result.insights.concerns.map((concern, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                      <span>{concern}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Spending Patterns */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Padrões de Gastos Identificados</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {result.insights.spendingPatterns.map((pattern, idx) => (
                  <div key={idx} className="p-4 bg-secondary/50 rounded-lg">
                    <p className="font-bold text-lg mb-2">{pattern.pattern}</p>
                    <div className="grid md:grid-cols-2 gap-4 mt-3">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Impacto:</p>
                        <p className="text-sm">{pattern.impact}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Recomendação:</p>
                        <p className="text-sm text-primary font-medium">{pattern.recommendation}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Budget Suggestions */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Sugestões de Orçamento
              </CardTitle>
              <CardDescription>Otimize seus gastos por categoria</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {result.insights.budgetSuggestions.map((suggestion, idx) => (
                  <div key={idx} className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border-2 border-blue-100">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="font-bold text-lg">{suggestion.category}</h3>
                      <Badge variant="outline" className="bg-green-100 text-green-800">
                        Economia: {formatCurrency(suggestion.potentialSaving)}
                      </Badge>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Gasto Atual</p>
                        <p className="text-2xl font-bold text-red-600">
                          {formatCurrency(suggestion.currentSpending)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Orçamento Sugerido</p>
                        <p className="text-2xl font-bold text-green-600">
                          {formatCurrency(suggestion.suggestedBudget)}
                        </p>
                      </div>
                    </div>

                    <Separator className="my-3" />

                    <div>
                      <p className="text-sm font-medium mb-2">Dicas para Reduzir:</p>
                      <ul className="space-y-1">
                        {suggestion.tips.map((tip, tipIdx) => (
                          <li key={tipIdx} className="text-sm flex items-start gap-2">
                            <span className="text-primary font-bold">•</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Transactions */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Maiores Transações</CardTitle>
              <CardDescription>Top 15 gastos do período</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px]">
                <div className="space-y-3 pr-4">
                  {result.topTransactions.map((tx, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-4 bg-secondary/50 rounded-lg hover:bg-secondary transition-colors">
                      <div className="flex-shrink-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold truncate">{tx.merchant}</p>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <Badge variant="secondary" className="text-xs">{tx.category}</Badge>
                          {tx.subcategory && (
                            <Badge variant="outline" className="text-xs">{tx.subcategory}</Badge>
                          )}
                          <span className="text-xs text-muted-foreground">{tx.date}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{tx.cardName}</p>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <p className="text-xl font-bold text-primary">{formatCurrency(tx.amount)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};