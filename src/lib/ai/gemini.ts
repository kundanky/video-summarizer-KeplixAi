import { GoogleGenAI } from "@google/genai";
import type { AIProvider } from "./provider";

export class GeminiProvider implements AIProvider {
  private genAI: GoogleGenAI;
  private model: string;

  constructor(apiKey: string, modelName: string) {
    this.genAI = new GoogleGenAI({ apiKey });
    this.model = modelName && modelName.trim() !== '' ? modelName : 'gemini-3.5-flash-lite';
  }

  async summarize(text: string): Promise<string> {
    const response = await this.genAI.models.generateContent({
      model: this.model,
      contents: text,
    });
    return response.text ?? '';
  }
}
