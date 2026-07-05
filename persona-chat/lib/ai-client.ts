import dotenv from "dotenv"
dotenv.config()


import { OpenAI } from "openai";

export const aiClient = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

export const MODEL = process.env.GEMINI_MODEL; 