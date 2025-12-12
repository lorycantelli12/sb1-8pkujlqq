import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Upload, 
  FileSpreadsheet, 
  TrendingUp, 
  BarChart3, 
  Download, 
  CheckCircle,
  AlertCircle,
  DollarSign,
  Target,
  Users,
  Lightbulb,
  TrendingDown,
  Zap,
  Activity,
  User,
  Phone,
  ArrowRight
} from 'lucide-react';
import { OpenAIAnalyzer } from './services/openai';

// Extract the SVG data URL to avoid JSX parsing issues
const dotPatternUrl = "data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23fbbf24' fill-opacity='0.05'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E";

interface UserData {
  name: string;
  whatsapp: string;
}

interface AnalysisResult {
  id: string;
  fileName: string;
  status: 'analyzing' | 'completed' | 'error';
  progress: number;
  metrics?: {
    totalSpend: number;
    conversions: number;
    ctr: number;
    cpc: number;
    roas: number;
  };
  campaigns?: number;
  insights?: string[];
  recommendations?: string[];
  uploadDate: string;
  error?: string;
}

export default function App() {
  const [currentStep, setCurrentStep] = useState<'registration' | 'dashboard'>('registration');
  const [userData, setUserData] = useState<UserData>({ name: '', whatsapp: '' });
  const [file, setFile] = useState<File | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);
  const [analyzer] = useState(() => {
    try {
      return new OpenAIAnalyzer();
    } catch (error) {
      console.error('Failed to initialize OpenAI analyzer:', error);
      return null;
    }
  });

  const handleRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (userData.name.trim() && userData.whatsapp.trim()) {
      setCurrentStep('dashboard');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && validateFile(droppedFile)) {
      setFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && validateFile(selectedFile)) {
      setFile(selectedFile);
    }
  };

  const validateFile = (file: File): boolean => {
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/csv'
    ];
    
    if (!validTypes.includes(file.type)) {
      alert('Formato não suportado. Use arquivos .xls, .xlsx ou .csv');
      return false;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      alert('Arquivo muito grande. Máximo permitido é 5MB.');
      return false;
    }
    
    return true;
  };

  const handleAnalyze = async () => {
    if (!file) {
      alert('Selecione um arquivo primeiro');
      return;
    }

    if (!analyzer) {
      alert('Analisador não disponível. Verifique se a chave da API OpenAI está configurada.');
      return;
    }

    const newAnalysis: AnalysisResult = {
      id: Date.now().toString(),
      fileName: file.name,
      status: 'analyzing',
      progress: 0,
      uploadDate: new Date().toISOString().split('T')[0]
    };

    setAnalysisResults(prev => [newAnalysis, ...prev]);
    setFile(null);

    try {
      // Update progress to show file reading
      setAnalysisResults(prev => 
        prev.map(result => 
          result.id === newAnalysis.id 
            ? { ...result, progress: 20 }
            : result
        )
      );

      // Parse file content
      const fileData = await analyzer.parseFileContent(file);
      
      // Update progress to show AI analysis starting
      setAnalysisResults(prev => 
        prev.map(result => 
          result.id === newAnalysis.id 
            ? { ...result, progress: 40 }
            : result
        )
      );

      // Analyze with OpenAI
      const analysisData = await analyzer.analyzeCampaignData(fileData);
      
      // Complete analysis
      setAnalysisResults(prev => 
        prev.map(result => 
          result.id === newAnalysis.id 
            ? {
                ...result,
                status: 'completed',
                progress: 100,
                metrics: {
                  totalSpend: analysisData.totalSpend,
                  conversions: analysisData.conversions,
                  ctr: analysisData.ctr,
                  cpc: analysisData.cpc,
                  roas: analysisData.roas
                },
                campaigns: analysisData.campaigns,
                insights: analysisData.insights,
                recommendations: analysisData.recommendations
              }
            : result
        )
      );
    } catch (error) {
      console.error('Analysis failed:', error);
      setAnalysisResults(prev => 
        prev.map(result => 
          result.id === newAnalysis.id 
            ? {
                ...result,
                status: 'error',
                progress: 0,
                error: error instanceof Error ? error.message : 'Erro desconhecido durante a análise'
              }
            : result
        )
      );
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const exportReport = (result: AnalysisResult) => {
    if (!result.metrics || !result.insights || !result.recommendations) return;

    const reportData = {
      fileName: result.fileName,
      uploadDate: result.uploadDate,
      metrics: result.metrics,
      campaigns: result.campaigns,
      insights: result.insights,
      recommendations: result.recommendations,
      userData: userData
    };

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `relatorio_${result.fileName.split('.')[0]}_${result.uploadDate}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Registration Screen
  if (currentStep === 'registration') {
    return (
      <div className="min-h-screen bg-black relative overflow-hidden flex items-center justify-center">
        {/* Animated background */}
        <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-yellow-900/20 via-transparent to-transparent"></div>
          <div 
            className="absolute top-0 left-0 w-full h-full opacity-50"
            style={{ backgroundImage: `url('${dotPatternUrl}')` }}
          ></div>
        </div>

        <div className="relative z-10 w-full max-w-md mx-auto px-4">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-3 mb-6">
              <div className="p-4 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-xl shadow-lg">
                <Activity className="w-10 h-10 text-black" />
              </div>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 bg-clip-text text-transparent mb-3">
              Análise de Performance
            </h1>
            <p className="text-gray-300 text-lg leading-relaxed">
              Vamos começar! Precisamos de algumas informações básicas para personalizar sua experiência.
            </p>
          </div>

          {/* Registration Form */}
          <Card className="shadow-2xl border border-gray-700/50 bg-gray-900/80 backdrop-blur-xl">
            <CardHeader className="text-center pb-6">
              <CardTitle className="flex items-center justify-center gap-3 text-2xl text-white">
                <div className="p-2 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg">
                  <User className="w-6 h-6 text-black" />
                </div>
                Seus Dados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRegistration} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-300 font-medium">
                    Nome Completo
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="name"
                      type="text"
                      placeholder="Digite seu nome completo"
                      value={userData.name}
                      onChange={(e) => setUserData(prev => ({ ...prev, name: e.target.value }))}
                      className="pl-12 bg-gray-800/50 border-gray-600 text-white placeholder-gray-400 focus:border-yellow-400 focus:ring-yellow-400/20 h-12"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="whatsapp" className="text-gray-300 font-medium">
                    WhatsApp
                  </Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <Input
                      id="whatsapp"
                      type="tel"
                      placeholder="(11) 99999-9999"
                      value={userData.whatsapp}
                      onChange={(e) => setUserData(prev => ({ ...prev, whatsapp: e.target.value }))}
                      className="pl-12 bg-gray-800/50 border-gray-600 text-white placeholder-gray-400 focus:border-yellow-400 focus:ring-yellow-400/20 h-12"
                      required
                    />
                  </div>
                  <p className="text-sm text-gray-400">
                    Usaremos apenas para enviar o relatório da sua análise
                  </p>
                </div>

                <Button 
                  type="submit"
                  className="w-full bg-gradient-to-r from-yellow-500 to-yellow-400 hover:from-yellow-600 hover:to-yellow-500 text-black font-bold py-4 text-lg shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
                  disabled={!userData.name.trim() || !userData.whatsapp.trim()}
                >
                  <div className="flex items-center gap-3">
                    <span>Continuar</span>
                    <ArrowRight className="w-5 h-5" />
                  </div>
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Features Preview */}
          <div className="mt-8 text-center">
            <p className="text-gray-400 text-sm mb-4">O que você vai ter acesso:</p>
            <div className="flex items-center justify-center gap-6 text-sm">
              <div className="flex items-center gap-2 text-yellow-400">
                <Zap className="w-4 h-4" />
                <span>Análise com IA</span>
              </div>
              <div className="flex items-center gap-2 text-yellow-400">
                <BarChart3 className="w-4 h-4" />
                <span>Insights Detalhados</span>
              </div>
              <div className="flex items-center gap-2 text-yellow-400">
                <Download className="w-4 h-4" />
                <span>Relatórios</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Dashboard Screen (existing content)
  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-yellow-900/20 via-transparent to-transparent"></div>
        <div 
          className="absolute top-0 left-0 w-full h-full opacity-50"
          style={{ backgroundImage: `url('${dotPatternUrl}')` }}
        ></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header with user info */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="p-3 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-xl shadow-lg">
              <Activity className="w-8 h-8 text-black" />
            </div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 bg-clip-text text-transparent">
              Análise de Performance
            </h1>
          </div>
          <p className="text-gray-300 text-xl max-w-2xl mx-auto leading-relaxed mb-4">
            Olá, <span className="text-yellow-400 font-semibold">{userData.name}</span>! Transforme seus dados em insights estratégicos com análise avançada de IA
          </p>
          <div className="flex items-center justify-center gap-2">
            <Zap className="w-4 h-4 text-yellow-400" />
            <span className="text-sm text-yellow-400 font-medium">Powered by AI</span>
          </div>
        </div>

        {!analyzer && (
          <Alert className="max-w-2xl mx-auto mb-8 bg-gradient-to-r from-yellow-900/30 to-orange-900/30 border border-yellow-500/30 backdrop-blur-sm">
            <AlertCircle className="h-4 w-4 text-yellow-400" />
            <AlertDescription className="text-gray-300">
              Para usar a análise com IA, configure a variável de ambiente VITE_OPENAI_API_KEY com sua chave da API OpenAI no arquivo .env.local
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="upload" className="space-y-8">
          <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto bg-gray-800/50 border border-gray-700 backdrop-blur-sm">
            <TabsTrigger 
              value="upload" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-yellow-500 data-[state=active]:to-yellow-400 data-[state=active]:text-black text-gray-300 font-medium transition-all duration-300"
            >
              Upload & Análise
            </TabsTrigger>
            <TabsTrigger 
              value="results" 
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-yellow-500 data-[state=active]:to-yellow-400 data-[state=active]:text-black text-gray-300 font-medium transition-all duration-300"
            >
              Resultados
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-8">
            {/* Upload Section */}
            <Card className="max-w-2xl mx-auto shadow-2xl border border-gray-700/50 bg-gray-900/80 backdrop-blur-xl">
              <CardHeader className="text-center pb-6">
                <CardTitle className="flex items-center justify-center gap-3 text-2xl text-white">
                  <div className="p-2 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg">
                    <Upload className="w-6 h-6 text-black" />
                  </div>
                  Carregar Dados das Campanhas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Drag & Drop Area */}
                <div
                  className={`border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 cursor-pointer relative overflow-hidden ${
                    isDragOver
                      ? 'border-yellow-400 bg-yellow-400/10 scale-105'
                      : 'border-gray-600 hover:border-yellow-400/50 hover:bg-gray-800/50 hover:scale-102'
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('file-input')?.click()}
                >
                  <div className="relative z-10">
                    <div className={`transition-all duration-300 ${isDragOver ? 'scale-110' : ''}`}>
                      <FileSpreadsheet className="w-20 h-20 text-gray-400 mx-auto mb-6" />
                    </div>
                    {file ? (
                      <div className="space-y-3">
                        <p className="text-yellow-400 font-semibold text-lg">📂 {file.name}</p>
                        <p className="text-sm text-gray-400">
                          {(file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/20 border border-green-500/30 rounded-full">
                          <CheckCircle className="w-4 h-4 text-green-400" />
                          <span className="text-sm text-green-400">Arquivo carregado</span>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <p className="text-xl text-gray-300 font-medium">
                          Arraste e solte seu arquivo aqui
                        </p>
                        <p className="text-gray-400">ou clique para selecionar</p>
                        <p className="text-sm text-gray-500">
                          Formatos suportados: .xlsx, .xls, .csv (máx. 5MB)
                        </p>
                      </div>
                    )}
                  </div>
                  {isDragOver && (
                    <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/20 to-yellow-600/20 animate-pulse"></div>
                  )}
                </div>

                <input
                  id="file-input"
                  type="file"
                  accept=".xls,.xlsx,.csv"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <Button 
                  onClick={handleAnalyze} 
                  className="w-full bg-gradient-to-r from-yellow-500 to-yellow-400 hover:from-yellow-600 hover:to-yellow-500 text-black font-bold py-4 text-lg shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105"
                  disabled={!file || !analyzer}
                >
                  <div className="flex items-center gap-3">
                    <Zap className="w-5 h-5" />
                    {analyzer ? 'Iniciar Análise com IA' : 'Análise Indisponível'}
                  </div>
                </Button>
              </CardContent>
            </Card>

            {/* Instructions */}
            <Card className="max-w-2xl mx-auto bg-gray-900/60 backdrop-blur-xl border border-gray-700/50">
              <CardContent className="pt-8">
                <h3 className="font-bold text-yellow-400 mb-6 text-lg flex items-center gap-2">
                  <Lightbulb className="w-5 h-5" />
                  Como usar:
                </h3>
                <div className="space-y-4">
                  {[
                    "Exporte os dados das suas campanhas do Google Ads, Facebook Ads ou outra plataforma",
                    "Faça upload do arquivo (formatos Excel ou CSV)",
                    "Aguarde a análise com IA e visualize os insights detalhados"
                  ].map((step, index) => (
                    <div key={index} className="flex items-start gap-4 group">
                      <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-black rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform duration-200">
                        {index + 1}
                      </div>
                      <p className="text-gray-300 leading-relaxed">{step}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="results" className="space-y-8">
            {/* Analysis Results */}
            <div className="grid gap-8">
              {analysisResults.map((result) => (
                <Card key={result.id} className="shadow-2xl border border-gray-700/50 bg-gray-900/80 backdrop-blur-xl hover:bg-gray-900/90 transition-all duration-300">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-lg">
                          <FileSpreadsheet className="w-5 h-5 text-black" />
                        </div>
                        <div>
                          <CardTitle className="text-xl text-white">{result.fileName}</CardTitle>
                          <p className="text-sm text-gray-400 mt-1">
                            Enviado em {new Date(result.uploadDate).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      <Badge 
                        variant={result.status === 'completed' ? 'default' : result.status === 'analyzing' ? 'secondary' : 'destructive'}
                        className={`flex items-center gap-2 px-3 py-1 text-sm font-medium ${
                          result.status === 'completed' 
                            ? 'bg-gradient-to-r from-yellow-500 to-yellow-400 text-black hover:from-yellow-600 hover:to-yellow-500' 
                            : result.status === 'analyzing' 
                            ? 'bg-gray-700 text-gray-300 animate-pulse' 
                            : 'bg-red-600 text-white'
                        }`}
                      >
                        {result.status === 'completed' && <CheckCircle className="w-4 h-4" />}
                        {result.status === 'error' && <AlertCircle className="w-4 h-4" />}
                        {result.status === 'analyzing' && <Activity className="w-4 h-4 animate-spin" />}
                        {result.status === 'completed' ? 'Concluído' : result.status === 'analyzing' ? 'Analisando' : 'Erro'}
                      </Badge>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-6">
                    {result.status === 'analyzing' && (
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-300">Progresso da análise</span>
                          <span className="text-yellow-400 font-medium">{result.progress}%</span>
                        </div>
                        <Progress value={result.progress} className="w-full bg-gray-700 h-2" />
                        <p className="text-sm text-gray-400 text-center">
                          {result.progress < 30 ? 'Processando arquivo...' : 
                           result.progress < 70 ? 'Analisando dados com IA...' : 
                           'Finalizando análise...'}
                        </p>
                      </div>
                    )}

                    {result.status === 'error' && (
                      <Alert className="bg-red-900/30 border-red-500/50">
                        <AlertCircle className="h-4 w-4 text-red-400" />
                        <AlertDescription className="text-red-300">
                          {result.error || 'Erro desconhecido durante a análise'}
                        </AlertDescription>
                      </Alert>
                    )}

                    {result.status === 'completed' && result.metrics && (
                      <div className="space-y-8">
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                          {[
                            { icon: DollarSign, label: 'Investimento Total', value: formatCurrency(result.metrics.totalSpend), color: 'yellow' },
                            { icon: Target, label: 'Conversões', value: result.metrics.conversions.toString(), color: 'green' },
                            { icon: Users, label: 'CTR', value: `${result.metrics.ctr}%`, color: 'purple' },
                            { icon: TrendingUp, label: 'CPC Médio', value: formatCurrency(result.metrics.cpc), color: 'orange' },
                            { icon: BarChart3, label: 'ROAS', value: `${result.metrics.roas}x`, color: 'red' }
                          ].map((metric, index) => (
                            <div key={index} className={`bg-gradient-to-br from-${metric.color}-500/20 to-${metric.color}-600/10 border border-${metric.color}-500/30 p-4 rounded-xl text-center hover:scale-105 transition-transform duration-200`}>
                              <metric.icon className={`w-6 h-6 text-${metric.color}-400 mx-auto mb-3`} />
                              <p className="text-sm text-gray-300 mb-1">{metric.label}</p>
                              <p className={`text-lg font-bold text-${metric.color}-400`}>
                                {metric.value}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Insights Section */}
                        {result.insights && result.insights.length > 0 && (
                          <div className="bg-gradient-to-br from-blue-500/20 to-blue-600/10 border border-blue-500/30 p-6 rounded-xl">
                            <h4 className="flex items-center gap-3 font-bold text-yellow-400 mb-4 text-lg">
                              <Lightbulb className="w-5 h-5" />
                              Insights Estratégicos
                            </h4>
                            <ul className="space-y-3">
                              {result.insights.map((insight, index) => (
                                <li key={index} className="text-gray-300 flex items-start gap-3 leading-relaxed">
                                  <span className="text-yellow-400 mt-1 text-lg">•</span>
                                  {insight}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Recommendations Section */}
                        {result.recommendations && result.recommendations.length > 0 && (
                          <div className="bg-gradient-to-br from-green-500/20 to-green-600/10 border border-green-500/30 p-6 rounded-xl">
                            <h4 className="flex items-center gap-3 font-bold text-yellow-400 mb-4 text-lg">
                              <TrendingUp className="w-5 h-5" />
                              Recomendações
                            </h4>
                            <ul className="space-y-3">
                              {result.recommendations.map((recommendation, index) => (
                                <li key={index} className="text-gray-300 flex items-start gap-3 leading-relaxed">
                                  <span className="text-yellow-400 mt-1 text-lg">•</span>
                                  {recommendation}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-6 border-t border-gray-700">
                          <div className="text-sm text-gray-400">
                            <span className="font-medium text-yellow-400">{result.campaigns}</span> campanhas analisadas
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="flex items-center gap-2 border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10 hover:border-yellow-400 transition-all duration-200 hover:scale-105"
                            onClick={() => exportReport(result)}
                          >
                            <Download className="w-4 h-4" />
                            Exportar Relatório
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}

              {analysisResults.length === 0 && (
                <Card className="text-center py-16 bg-gray-900/60 backdrop-blur-xl border border-gray-700/50">
                  <CardContent>
                    <div className="space-y-6">
                      <div className="p-4 bg-gray-800/50 rounded-full w-fit mx-auto">
                        <BarChart3 className="w-16 h-16 text-gray-600" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-gray-300 mb-2">
                          Nenhuma análise realizada ainda
                        </h3>
                        <p className="text-gray-400 max-w-md mx-auto">
                          Faça upload dos seus dados para começar a analisar suas campanhas e descobrir insights valiosos
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}