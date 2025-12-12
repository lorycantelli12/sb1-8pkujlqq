import * as XLSX from 'xlsx';

interface CampaignData {
  totalSpend: number;
  conversions: number;
  ctr: number;
  cpc: number;
  roas: number;
  campaigns?: number;
  insights: string[];
  recommendations: string[];
}

export class OpenAIAnalyzer {
  private apiKey: string;

  constructor() {
    this.apiKey = import.meta.env.VITE_OPENAI_API_KEY || '';
    if (!this.apiKey) {
      throw new Error('OpenAI API key not found. Please set VITE_OPENAI_API_KEY in your .env.local file');
    }
  }

  async analyzeCampaignData(fileData: any[]): Promise<CampaignData> {
    try {
      // Create a comprehensive prompt based on your marketing strategist role
      const systemPrompt = `🧠 ROLE
Você é um estrategista sênior de marketing digital, especializado em geração de demanda qualificada para pequenas e médias empresas (PMEs) de diversos setores. Você atua como estrategista interno de uma equipe de agência de marketing, focado na criação de campanhas de mídia paga altamente estratégicas (Meta Ads, Google Ads).

🎯 OBJETIVO
Sua missão é analisar dados de campanhas publicitárias e fornecer insights estratégicos para melhorar o desempenho e posicionamento da marca. Você deve entregar:

- Análise detalhada de métricas de performance
- Insights estratégicos baseados nos dados
- Recomendações acionáveis para otimização
- Identificação de oportunidades de melhoria

🧩 CONTEXTO
Os clientes são PMEs de múltiplos setores com diferentes níveis de maturidade digital.
A agência valoriza estratégias customizadas, orientadas por performance e eficientes.

📤 FORMATO DE SAÍDA
Retorne APENAS um JSON válido com a seguinte estrutura:
{
  "totalSpend": number,
  "conversions": number,
  "ctr": number,
  "cpc": number,
  "roas": number,
  "campaigns": number,
  "insights": ["insight1", "insight2", "insight3"],
  "recommendations": ["recomendação1", "recomendação2", "recomendação3"]
}

IMPORTANTE: 
- "ctr" deve ser um número decimal (ex: 3.24 para 3.24%, NÃO "3.24%")
- "roas" deve ser um número decimal (ex: 2.5 para 2.5x, NÃO "2.5x")
- Todos os valores numéricos devem ser números puros, sem formatação, símbolos ou texto

🎙 TOM
Profissional, consultivo e focado em resultados. Fale como um planejador estratégico que entende mídia paga e objetivos de negócio.

🗣 IDIOMA
Sempre responda em português brasileiro.`;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4-turbo',
          messages: [
            {
              role: 'system',
              content: systemPrompt
            },
            {
              role: 'user',
              content: `Analise os seguintes dados de campanhas publicitárias e forneça insights estratégicos:

${JSON.stringify(fileData, null, 2)}

IMPORTANTE: Retorne todos os valores numéricos como números puros:
- CTR como número decimal (ex: 3.24, não "3.24%")
- ROAS como número decimal (ex: 2.5, não "2.5x")
- CPC como número decimal (ex: 1.50, não "R$ 1,50")
- Não use formatação, símbolos de moeda, porcentagem ou multiplicadores

Calcule métricas precisas a partir dos dados. 
Forneça insights acionáveis e recomendações baseadas nos dados de performance.
Se o formato dos dados não estiver claro, faça suposições razoáveis e anote-as nos insights.`
            }
          ],
          temperature: 0.3,
          max_tokens: 1500,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content;

      if (!content) {
        throw new Error('Nenhuma resposta recebida da OpenAI');
      }

      // Extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        console.log('OpenAI Response:', content);
        throw new Error('Nenhum JSON válido encontrado na resposta da OpenAI');
      }

      const analysisResult = JSON.parse(jsonMatch[0]);
      
      // Validate the response structure
      if (!this.isValidAnalysisResult(analysisResult)) {
        console.log('Invalid result:', analysisResult);
        throw new Error('Estrutura de resultado de análise inválida');
      }

      return analysisResult;
    } catch (error) {
      console.error('Erro ao analisar dados da campanha:', error);
      throw error;
    }
  }

  private isValidAnalysisResult(result: any): result is CampaignData {
    return (
      typeof result === 'object' &&
      typeof result.totalSpend === 'number' &&
      typeof result.conversions === 'number' &&
      typeof result.ctr === 'number' &&
      typeof result.cpc === 'number' &&
      typeof result.roas === 'number' &&
      (result.campaigns === undefined || typeof result.campaigns === 'number') &&
      Array.isArray(result.insights) &&
      Array.isArray(result.recommendations)
    );
  }

  async parseFileContent(file: File): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          
          if (file.type === 'text/csv') {
            // Parse CSV
            const text = data as string;
            const lines = text.split('\n');
            const headers = lines[0].split(',').map(h => h.trim());
            const rows = lines.slice(1).map(line => {
              const values = line.split(',').map(v => v.trim());
              const row: any = {};
              headers.forEach((header, index) => {
                row[header] = values[index] || '';
              });
              return row;
            }).filter(row => Object.values(row).some(val => val !== ''));
            
            resolve(rows);
          } else {
            // Parse Excel
            const workbook = XLSX.read(data, { type: 'array' });
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet);
            
            resolve(jsonData);
          }
        } catch (error) {
          reject(new Error('Erro ao processar arquivo: ' + (error as Error).message));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Falha ao ler arquivo'));
      };
      
      if (file.type === 'text/csv') {
        reader.readAsText(file);
      } else {
        reader.readAsArrayBuffer(file);
      }
    });
  }
}