import { GoogleGenAI, Modality } from "@google/genai";

// Initialize Gemini API
// NOTE: API key must be provided via process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateC64Concept = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: `Pixel art style, Commodore 64 aesthetic, retro computer graphics, dithering, ${prompt}`,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/jpeg',
        aspectRatio: '3:4', // Closer to 320x200 / 160x200 aspect
      },
    });

    const base64ImageBytes = response.generatedImages?.[0]?.image?.imageBytes;
    if (!base64ImageBytes) {
      throw new Error("No image generated");
    }
    return `data:image/jpeg;base64,${base64ImageBytes}`;
  } catch (error) {
    console.error("Gemini Image Generation Error:", error);
    throw error;
  }
};

export const getC64TechnicalAdvice = async (query: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an expert Commodore 64 demo scene coder and pixel artist. Provide short, technical, and encouraging advice about this request: "${query}". Keep it under 50 words.`,
    });
    return response.text || "No advice generated.";
  } catch (error) {
    console.error("Gemini Text Generation Error:", error);
    return "System error: Unable to contact AI mainframe.";
  }
};
