import React, { useState, useEffect } from 'react';
import { AIConfig, AIProvider, ResumeData, ResumeTheme } from './types';
import ResumeForm from './components/ResumeForm';
import ResumePreview from './components/ResumePreview';
import { FileText, Eye, Edit3, Download, X, Sparkles, Check, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { saveAs } from 'file-saver';
import { buildDateRange, buildSingleDate } from './utils/date';
import { extractTextFromResumeFile, traditionalParseResumeText } from './utils/resumeParsing';
import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  HeadingLevel, 
  AlignmentType,
  BorderStyle,
  Table,
  TableRow,
  TableCell,
  WidthType
} from 'docx';

const INITIAL_DATA: ResumeData = {
  candidateInfo: {},
  education: [],
  campusExperience: [],
  internships: [],
  projects: [],
  papers: [],
  competitions: [],
  awards: [],
  patents: [],
  softwareCopyrights: [],
  skills: {},
  style: 'modern'
};

const AI_PRESETS: Record<Exclude<AIProvider, 'custom'>, Omit<AIConfig, 'apiKey' | 'autoPolishDescriptions'>> = {
  deepseek: {
    provider: 'deepseek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    supportsVision: false,
  },
  doubao: {
    provider: 'doubao',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    model: '',
    supportsVision: true,
  },
  gemini: {
    provider: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.5-flash',
    supportsVision: true,
  },
};

const DEFAULT_AI_CONFIG: AIConfig = {
  provider: 'gemini',
  baseUrl: AI_PRESETS.gemini.baseUrl,
  apiKey: '',
  model: AI_PRESETS.gemini.model,
  supportsVision: AI_PRESETS.gemini.supportsVision,
  autoPolishDescriptions: false,
};

type ChatMessage = {
  role: 'system' | 'user';
  content: string | Array<
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } }
  >;
};

const normalizeBaseUrl = (baseUrl: string) => {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/chat/completions') ? trimmed.slice(0, -'/chat/completions'.length) : trimmed;
};

const getChatCompletionsUrl = (baseUrl: string) => {
  const normalized = normalizeBaseUrl(baseUrl);
  return normalized ? `${normalized}/chat/completions` : '';
};

const extractJson = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error('模型没有返回内容。');
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/```\s*([\s\S]*?)```/i);
    if (match?.[1]) {
      return JSON.parse(match[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('返回结果不是合法 JSON。');
  }
};

const ensureListIds = (arr?: Record<string, unknown>[]) =>
  arr?.map(item => ({ ...item, id: crypto.randomUUID() })) || [];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const oklabToLinearSrgb = (l: number, a: number, b: number) => {
  const ll = l + 0.3963377774 * a + 0.2158037573 * b;
  const mm = l - 0.1055613458 * a - 0.0638541728 * b;
  const ss = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = ll ** 3;
  const m3 = mm ** 3;
  const s3 = ss ** 3;

  return {
    r: +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  };
};

const linearToSrgb = (value: number) => {
  if (value <= 0.0031308) {
    return 12.92 * value;
  }
  return 1.055 * (value ** (1 / 2.4)) - 0.055;
};

const parsePercentOrNumber = (value: string, percentScale = 1) => {
  const trimmed = value.trim();
  if (trimmed.endsWith('%')) {
    return Number.parseFloat(trimmed) / 100 * percentScale;
  }
  return Number.parseFloat(trimmed);
};

const convertSingleOklch = (input: string) => {
  const match = input.trim().match(/^oklch\(\s*([^\s]+)\s+([^\s]+)\s+([^\s/]+)(?:\s*\/\s*([^)]+))?\s*\)$/i);
  if (!match) return input;

  const [, lightnessToken, chromaToken, hueToken, alphaToken] = match;
  const lightness = parsePercentOrNumber(lightnessToken);
  const chroma = Number.parseFloat(chromaToken);
  const hue = Number.parseFloat(hueToken);
  const alpha = alphaToken ? parsePercentOrNumber(alphaToken) : 1;

  if ([lightness, chroma, hue, alpha].some(Number.isNaN)) {
    return input;
  }

  const hueInRadians = hue * Math.PI / 180;
  const a = chroma * Math.cos(hueInRadians);
  const b = chroma * Math.sin(hueInRadians);
  const srgb = oklabToLinearSrgb(lightness, a, b);

  const red = Math.round(clamp(linearToSrgb(srgb.r), 0, 1) * 255);
  const green = Math.round(clamp(linearToSrgb(srgb.g), 0, 1) * 255);
  const blue = Math.round(clamp(linearToSrgb(srgb.b), 0, 1) * 255);
  const normalizedAlpha = clamp(alpha, 0, 1);

  if (normalizedAlpha >= 1) {
    return `rgb(${red}, ${green}, ${blue})`;
  }

  return `rgba(${red}, ${green}, ${blue}, ${normalizedAlpha})`;
};

const sanitizeStyleValue = (value: string) =>
  value.replace(/oklch\([^)]*\)/gi, (match) => convertSingleOklch(match));

const copyResolvedStyles = (source: Element, target: Element) => {
  const computedStyle = window.getComputedStyle(source);
  const targetStyle = (target as HTMLElement).style;

  Array.from(computedStyle).forEach((property) => {
    if (property.startsWith('--')) return;
    const value = computedStyle.getPropertyValue(property);
    const priority = computedStyle.getPropertyPriority(property);
    if (!value) return;
    targetStyle.setProperty(property, sanitizeStyleValue(value), priority);
  });

  target.removeAttribute('class');
};

const buildSanitizedSnapshot = (element: HTMLElement) => {
  const clonedRoot = element.cloneNode(true) as HTMLElement;
  const sourceNodes = [element, ...Array.from(element.querySelectorAll('*'))] as HTMLElement[];
  const clonedNodes = [clonedRoot, ...Array.from(clonedRoot.querySelectorAll('*'))] as HTMLElement[];

  sourceNodes.forEach((sourceNode, index) => {
    const clonedNode = clonedNodes[index];
    if (!clonedNode) return;

    copyResolvedStyles(sourceNode, clonedNode);

    if (sourceNode instanceof HTMLImageElement && clonedNode instanceof HTMLImageElement) {
      clonedNode.src = sourceNode.currentSrc || sourceNode.src;
      clonedNode.srcset = '';
    }

    if (sourceNode instanceof HTMLCanvasElement && clonedNode instanceof HTMLCanvasElement) {
      const context = clonedNode.getContext('2d');
      if (context) {
        context.drawImage(sourceNode, 0, 0);
      }
    }
  });

  clonedRoot.style.width = `${element.scrollWidth}px`;
  clonedRoot.style.maxWidth = 'none';
  clonedRoot.style.margin = '0';

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-99999px';
  wrapper.style.top = '0';
  wrapper.style.zIndex = '-1';
  wrapper.style.background = '#f8fafc';
  wrapper.style.padding = '24px';
  wrapper.style.width = `${element.scrollWidth + 48}px`;
  wrapper.appendChild(clonedRoot);

  return { wrapper, clonedRoot };
};

const exportSnapshotAsJpeg = async (snapshotElement: HTMLElement, filename: string) => {
  const width = Math.ceil(snapshotElement.scrollWidth);
  const height = Math.ceil(snapshotElement.scrollHeight);

  if (!width || !height) {
    throw new Error('长图尺寸无效。');
  }

  const html2canvasModule = await import('html2canvas');
  const html2canvas = html2canvasModule.default;
  const canvas = await html2canvas(snapshotElement, {
    backgroundColor: '#f8fafc',
    scale: 2,
    useCORS: true,
    allowTaint: false,
    width,
    height,
    windowWidth: width,
    windowHeight: height,
    onclone: (clonedDocument) => {
      clonedDocument.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => node.remove());
      if (clonedDocument.body) {
        clonedDocument.body.removeAttribute('class');
        clonedDocument.body.style.margin = '0';
        clonedDocument.body.style.background = '#f8fafc';
      }
      if (clonedDocument.documentElement) {
        clonedDocument.documentElement.removeAttribute('class');
      }
    },
  });

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((value) => resolve(value), 'image/jpeg', 0.96);
  });

  if (!blob) {
    throw new Error('无法生成长图文件。');
  }

  saveAs(blob, filename);
};

const prepareDataForTranslation = (resumeData: ResumeData) => ({
  ...resumeData,
  candidateInfo: {
    ...resumeData.candidateInfo,
    photo: undefined,
  },
  theme: undefined,
  styleReference: undefined,
});

const mergeParsedData = (parsedData: Partial<ResumeData>, previous: ResumeData): ResumeData => {
  const applyList = <T extends Record<string, unknown>>(incoming: T[] | undefined, current: T[]) =>
    incoming ? ensureListIds(incoming) as unknown as T[] : current;

  return {
    ...previous,
    ...parsedData,
    candidateInfo: { ...previous.candidateInfo, ...parsedData.candidateInfo },
    skills: { ...previous.skills, ...parsedData.skills },
    education: applyList(parsedData.education as any[] | undefined, previous.education as any[]),
    internships: applyList(parsedData.internships as any[] | undefined, previous.internships as any[]),
    projects: applyList(parsedData.projects as any[] | undefined, previous.projects as any[]),
    papers: applyList(parsedData.papers as any[] | undefined, previous.papers as any[]),
    competitions: applyList(parsedData.competitions as any[] | undefined, previous.competitions as any[]),
    awards: applyList(parsedData.awards as any[] | undefined, previous.awards as any[]),
    patents: applyList(parsedData.patents as any[] | undefined, previous.patents as any[]),
    softwareCopyrights: applyList(parsedData.softwareCopyrights as any[] | undefined, previous.softwareCopyrights as any[]),
    campusExperience: applyList(parsedData.campusExperience as any[] | undefined, previous.campusExperience as any[]),
  };
};

export default function App() {
  const SHARE_ENTRY_ENABLED = false;
  const [data, setData] = useState<ResumeData>(() => {
    const saved = localStorage.getItem('resume_data');
    return saved ? JSON.parse(saved) : INITIAL_DATA;
  });
  const [aiConfig, setAiConfig] = useState<AIConfig>(() => {
    const saved = localStorage.getItem('resume_ai_config');
    if (!saved) return DEFAULT_AI_CONFIG;
    try {
      return { ...DEFAULT_AI_CONFIG, ...JSON.parse(saved) };
    } catch {
      return DEFAULT_AI_CONFIG;
    }
  });
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const [isTraditionalParsing, setIsTraditionalParsing] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPolishing, setIsPolishing] = useState<string | null>(null);
  const [polishResult, setPolishResult] = useState<{ original: string, polished: string, fieldId: string } | null>(null);

  useEffect(() => {
    localStorage.setItem('resume_data', JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    localStorage.setItem('resume_ai_config', JSON.stringify(aiConfig));
  }, [aiConfig]);

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const assertAiReady = (requireVision = false) => {
    if (!aiConfig.apiKey.trim()) {
      throw new Error('请先在“AI 接口设置”中填写 API Key。');
    }
    if (!aiConfig.baseUrl.trim()) {
      throw new Error('请先在“AI 接口设置”中填写 Base URL。');
    }
    if (!aiConfig.model.trim()) {
      throw new Error('请先在“AI 接口设置”中填写模型名称。');
    }
    if (requireVision && !aiConfig.supportsVision) {
      throw new Error('当前模型未开启视觉能力。请切换到支持图片理解的模型后再试。');
    }
  };

  const assertImageInputSupported = () => {
    const model = aiConfig.model.trim().toLowerCase();
    const supportsImageProtocol =
      aiConfig.provider === 'gemini' ||
      aiConfig.provider === 'doubao' ||
      /(vision|vl|omni|gpt-4o|gemini)/.test(model);

    if (!supportsImageProtocol) {
      throw new Error('当前模型不支持图片输入协议。请切换到 Gemini、豆包视觉模型或其他支持 image_url 的兼容模型。');
    }
  };

  const requestChatCompletion = async (messages: ChatMessage[], options?: { temperature?: number }) => {
    assertAiReady();
    const response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        baseUrl: aiConfig.baseUrl.trim(),
        apiKey: aiConfig.apiKey.trim(),
        model: aiConfig.model.trim(),
        messages,
        temperature: options?.temperature ?? 0.2,
      }),
    });

    let payload: any = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const message =
        payload?.error?.message ||
        payload?.message ||
        `请求失败（HTTP ${response.status}）。`;
      throw new Error(message);
    }

    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      const text = content
        .map(item => (item.type === 'text' ? item.text : ''))
        .join('\n')
        .trim();
      if (text) return text;
    }

    throw new Error('接口返回内容为空。');
  };

  const updateAiConfig = (fields: Partial<AIConfig>) => {
    setAiConfig(prev => ({ ...prev, ...fields }));
  };

  const applyAiPreset = (provider: AIProvider) => {
    if (provider === 'custom') {
      setAiConfig(prev => ({ ...prev, provider: 'custom' }));
      return;
    }
    const preset = AI_PRESETS[provider];
    setAiConfig(prev => ({
      ...prev,
      ...preset,
      apiKey: prev.provider === provider ? prev.apiKey : prev.apiKey,
    }));
  };

  const handleTraditionalParse = async (file: File) => {
    setIsTraditionalParsing(true);
    try {
      const text = await extractTextFromResumeFile(file);
      if (!text.trim()) {
        throw new Error('未能从文件中提取到有效文本。');
      }
      const parsedData = traditionalParseResumeText(text);
      setData(prev => mergeParsedData(parsedData, prev));
    } catch (error) {
      console.error('Traditional parsing failed:', error);
      alert(error instanceof Error ? `传统文本解析失败：${error.message}` : '传统文本解析失败，请重试。');
    } finally {
      setIsTraditionalParsing(false);
    }
  };

  const handleParse = async (file: File) => {
    setIsParsing(true);
    try {
      const isImage = file.type.startsWith('image/');
      const shouldPolish = aiConfig.autoPolishDescriptions;
      let responseText = '';

      if (isImage) {
        assertAiReady(true);
        assertImageInputSupported();
        const dataUrl = `data:${file.type};base64,${await fileToBase64(file)}`;
        responseText = await requestChatCompletion([
          {
            role: 'system',
            content: '你是一个专业的中文简历信息抽取助手。你必须只输出合法 JSON，不要包含 markdown、解释或额外文字。',
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `请解析这份简历图片，并严格输出 JSON。字段结构如下：
{
  "candidateInfo": {
    "name": "", "gender": "", "age": "", "politicalStatus": "", "phone": "", "email": "", "hometown": "", "currentLocation": "", "ethnicity": "", "graduationYear": "", "graduationDate": "",
    "highestDegree": "", "expectedSalary": "", "availableDate": "", "recentPatent": "",
    "intentPosition1": "", "intentPosition2": "", "intentLocation1": "", "intentLocation2": "", "hobbies": ""
  },
  "education": [{"timeRange":"","startDate":"","endDate":"","school":"","department":"","major":"","degree":"","degreeType":"","studyForm":"","labName":"","tutorName":"","researchDirection":"","rank":"","gpaScore":"","gpaTotal":""}],
  "campusExperience": [{"description":""}],
  "internships": [{"timeRange":"","startDate":"","endDate":"","company":"","position":"","skills":"","description":""}],
  "projects": [{"timeRange":"","startDate":"","endDate":"","name":"","role":"","description":""}],
  "papers": [{"name":"","type":"","authorOrder":"","publishTime":"","exactDate":"","link":"","description":""}],
  "competitions": [{"timeRange":"","startDate":"","endDate":"","name":"","type":"","result":"","description":""}],
  "awards": [{"time":"","exactDate":"","name":"","type":"","result":"","description":""}],
  "patents": [{"name":"","type":"","publishTime":"","exactDate":"","number":"","description":""}],
  "softwareCopyrights": [{"time":"","exactDate":"","name":"","type":"","description":""}],
  "skills": {"techStack":"","foreignLanguage":"","certificates":"","selfDescription":""}
}
要求：
1. 尽量完整提取，不确定时保留空字符串。
2. 只输出 JSON。
3. internships 数组同时包含“工作经历”和“实习经历”，不要遗漏正式工作内容。
4. ${shouldPolish ? '对校园经历、工作/实习经历、项目经验、论文、竞赛、奖项、专利、软著中的描述性文字按 SMART 原则做专业润色。' : '描述字段尽量保留原文语义，只做轻微清洗。'}
5. 如果识别到精确日期，优先填写 graduationDate、startDate、endDate、exactDate。`,
              },
              {
                type: 'image_url',
                image_url: { url: dataUrl },
              },
            ],
          },
        ]);
      } else {
        const text = await extractTextFromResumeFile(file);
        if (!text.trim()) {
          throw new Error('未能从文件中提取到有效文本。');
        }
        responseText = await requestChatCompletion([
          {
            role: 'system',
            content: '你是一个专业的中文简历信息抽取助手。你必须只输出合法 JSON，不要包含 markdown、解释或额外文字。',
          },
          {
            role: 'user',
            content: `请根据下面提取出的简历文本，整理成结构化 JSON。

字段结构：
{
  "candidateInfo": {
    "name": "", "gender": "", "age": "", "politicalStatus": "", "phone": "", "email": "", "hometown": "", "currentLocation": "", "ethnicity": "", "graduationYear": "", "graduationDate": "",
    "highestDegree": "", "expectedSalary": "", "availableDate": "", "recentPatent": "", "intentPosition1": "", "intentPosition2": "", "intentLocation1": "", "intentLocation2": "", "hobbies": ""
  },
  "education": [{"timeRange":"","startDate":"","endDate":"","school":"","department":"","major":"","degree":"","degreeType":"","studyForm":"","labName":"","tutorName":"","researchDirection":"","rank":"","gpaScore":"","gpaTotal":""}],
  "campusExperience": [{"description":""}],
  "internships": [{"timeRange":"","startDate":"","endDate":"","company":"","position":"","skills":"","description":""}],
  "projects": [{"timeRange":"","startDate":"","endDate":"","name":"","role":"","description":""}],
  "papers": [{"name":"","type":"","authorOrder":"","publishTime":"","exactDate":"","link":"","description":""}],
  "competitions": [{"timeRange":"","startDate":"","endDate":"","name":"","type":"","result":"","description":""}],
  "awards": [{"time":"","exactDate":"","name":"","type":"","result":"","description":""}],
  "patents": [{"name":"","type":"","publishTime":"","exactDate":"","number":"","description":""}],
  "softwareCopyrights": [{"time":"","exactDate":"","name":"","type":"","description":""}],
  "skills": {"techStack":"","foreignLanguage":"","certificates":"","selfDescription":""}
}

要求：
1. 只输出 JSON。
2. 不确定时保留空字符串。
3. internships 数组同时包含“工作经历”和“实习经历”，不要遗漏正式工作内容。
4. ${shouldPolish ? '对描述性文字按 SMART 原则润色，突出结果和量化成果。' : '描述性文字尽量保留原意，不要过度改写。'}
5. 如果只有年月或年份，也可继续填在 timeRange / publishTime / time / graduationYear 中。

简历文本如下：
${text}`,
          },
        ]);
      }

      const parsedData = extractJson(responseText);
      setData(prev => mergeParsedData(parsedData, prev));
    } catch (error) {
      console.error("Parsing failed:", error);
      alert(error instanceof Error ? `简历解析失败：${error.message}` : "简历解析失败，请重试。");
    } finally {
      setIsParsing(false);
    }
  };

  const handleAnalyzeStyle = async (file?: File, url?: string) => {
    setIsAnalyzing(true);
    try {
      const parts: Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }> = [
        { type: 'text', text: '分析提供的图片或网页链接的视觉风格，并严格输出 JSON。字段：primaryColor、secondaryColor、backgroundColor、textColor、accentColor、fontFamily、borderRadius。只输出 JSON。' }
      ];

      if (file) {
        assertAiReady(true);
        assertImageInputSupported();
        parts.push({
          type: 'image_url',
          image_url: {
            url: `data:${file.type};base64,${await fileToBase64(file)}`
          }
        });
      } else if (url) {
        const intro = parts[0];
        if (intro.type === 'text') {
          intro.text += ` 参考链接：${url}`;
        }
      }

      const responseText = await requestChatCompletion([{ role: 'user', content: parts }]);
      const theme = extractJson(responseText) as ResumeTheme;
      setData(prev => ({ ...prev, theme }));
    } catch (error) {
      console.error("Style analysis failed:", error);
      const message = error instanceof Error ? error.message : '风格分析失败，请重试。';
      const friendlyMessage = message.includes('unknown variant `image_url`')
        ? '当前模型不支持图片输入协议。请切换到 Gemini、豆包视觉模型或其他支持 image_url 的兼容模型。'
        : message;
      alert(`风格分析失败：${friendlyMessage}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyzeStyleText = async (prompt: string) => {
    setIsAnalyzing(true);
    try {
      assertAiReady();
      const responseText = await requestChatCompletion([
        {
          role: 'user',
          content: `你是一个专业的简历视觉设计助手。请根据下面的中文风格描述，输出一个严格合法的 JSON，用于生成简历主题。

字段：
{
  "primaryColor": "",
  "secondaryColor": "",
  "backgroundColor": "",
  "textColor": "",
  "accentColor": "",
  "fontFamily": "",
  "borderRadius": ""
}

要求：
1. 只输出 JSON。
2. 颜色使用 Hex 颜色值。
3. fontFamily 输出可直接用于 CSS 的字体族字符串。
4. borderRadius 输出如 "8px" 这样的值。

风格描述：
${prompt}`,
        }
      ]);

      const theme = extractJson(responseText) as ResumeTheme;
      setData(prev => ({ ...prev, theme }));
    } catch (error) {
      console.error("Style text analysis failed:", error);
      alert(error instanceof Error ? `文字风格生成失败：${error.message}` : '文字风格生成失败，请重试。');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePolish = async (text: string, fieldId: string) => {
    if (!text.trim()) return;
    setIsPolishing(fieldId);
    try {
      const responseText = await requestChatCompletion([
        {
          role: 'user',
          content: `你是一个专业的简历润色专家。请根据 SMART 原则对以下简历描述进行润色。保持专业、简洁，突出成果和量化指标。只输出润色后的文本，不要有解释。\n\n原文：${text}`
        }
      ]);

      setPolishResult({
        original: text,
        polished: responseText.trim(),
        fieldId
      });
    } catch (error) {
      console.error("Polishing failed:", error);
      alert(error instanceof Error ? `润色失败：${error.message}` : "润色失败，请重试。");
    } finally {
      setIsPolishing(null);
    }
  };

  const applyPolish = () => {
    if (!polishResult) return;
    const { polished, fieldId } = polishResult;
    
    const [type, id] = fieldId.split('-');
    
    if (type === 'campus') {
      setData(prev => ({
        ...prev,
        campusExperience: prev.campusExperience.map(item => item.id === id ? { ...item, description: polished } : item)
      }));
    } else if (type === 'intern') {
      setData(prev => ({
        ...prev,
        internships: prev.internships.map(item => item.id === id ? { ...item, description: polished } : item)
      }));
    } else if (type === 'project') {
      setData(prev => ({
        ...prev,
        projects: prev.projects.map(item => item.id === id ? { ...item, description: polished } : item)
      }));
    }
    
    setPolishResult(null);
  };

  const handleExportWord = async () => {
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          // 个人信息
          new Paragraph({
            children: [
              new TextRun({ text: data.candidateInfo.name || "姓名", bold: true, size: 32 }),
            ],
            alignment: AlignmentType.CENTER,
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `${data.candidateInfo.gender || ""} | ${data.candidateInfo.age || ""} | ${data.candidateInfo.phone || ""} | ${data.candidateInfo.email || ""} | ${data.candidateInfo.currentLocation || data.candidateInfo.hometown || ""}` }),
            ],
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
          }),

          // 教育背景
          new Paragraph({ text: "教育背景", heading: HeadingLevel.HEADING_1, spacing: { before: 400 } }),
          ...data.education.flatMap(edu => [
            new Paragraph({
              children: [
                new TextRun({ text: `${buildDateRange(edu.startDate, edu.endDate, edu.timeRange)}  ${edu.school}  ${edu.major}  ${edu.degree}`, bold: true }),
              ]
            }),
            new Paragraph({ text: `${edu.department || ""} ${edu.gpaScore ? `GPA: ${edu.gpaScore}/${edu.gpaTotal}` : ""}` })
          ]),

          // 工作/实习经历
          new Paragraph({ text: "工作/实习经历", heading: HeadingLevel.HEADING_1, spacing: { before: 400 } }),
          ...data.internships.flatMap(intern => [
            new Paragraph({
              children: [
                new TextRun({ text: `${buildDateRange(intern.startDate, intern.endDate, intern.timeRange)}  ${intern.company}  ${intern.position}`, bold: true }),
              ]
            }),
            new Paragraph({ text: intern.description || "" })
          ]),

          // 项目经验
          new Paragraph({ text: "项目经验", heading: HeadingLevel.HEADING_1, spacing: { before: 400 } }),
          ...data.projects.flatMap(proj => [
            new Paragraph({
              children: [
                new TextRun({ text: `${buildDateRange(proj.startDate, proj.endDate, proj.timeRange)}  ${proj.name}  ${proj.role}`, bold: true }),
              ]
            }),
            new Paragraph({ text: proj.description || "" })
          ]),

          // 校园经历
          new Paragraph({ text: "校园经历", heading: HeadingLevel.HEADING_1, spacing: { before: 400 } }),
          ...data.campusExperience.flatMap(exp => [
            new Paragraph({ text: exp.description || "" })
          ]),

          // 论文发表
          new Paragraph({ text: "论文发表", heading: HeadingLevel.HEADING_1, spacing: { before: 400 } }),
          ...data.papers.flatMap(paper => [
            new Paragraph({
              children: [
                new TextRun({ text: `${buildSingleDate(paper.exactDate, paper.publishTime)}  ${paper.name}`, bold: true }),
              ]
            }),
            new Paragraph({ text: `${paper.type} | ${paper.authorOrder}` }),
            new Paragraph({ text: paper.description || "" })
          ]),

          // 荣誉奖项
          new Paragraph({ text: "荣誉奖项", heading: HeadingLevel.HEADING_1, spacing: { before: 400 } }),
          ...data.awards.flatMap(award => [
            new Paragraph({
              children: [
                new TextRun({ text: `${buildSingleDate(award.exactDate, award.time)}  ${award.name}  ${award.result}`, bold: true }),
              ]
            })
          ]),

          // 技能描述
          new Paragraph({ text: "技能描述", heading: HeadingLevel.HEADING_1, spacing: { before: 400 } }),
          new Paragraph({ text: `技术栈：${data.skills.techStack || ""}` }),
          new Paragraph({ text: `外语：${data.skills.foreignLanguage || ""}` }),
          new Paragraph({ text: `证书：${data.skills.certificates || ""}` }),
          new Paragraph({ text: `自我评价：${data.skills.selfDescription || ""}` }),
        ],
      }],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `${data.candidateInfo.name || "resume"}.docx`);
  };

  const [isPrinting, setIsPrinting] = useState(false);
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isEnglishMode, setIsEnglishMode] = useState(false);
  const [previewLayout, setPreviewLayout] = useState<'continuous' | 'paged'>('continuous');
  const [compactMode, setCompactMode] = useState(false);
  const [translatedData, setTranslatedData] = useState<ResumeData | null>(null);
  const [translationDirty, setTranslationDirty] = useState(false);

  useEffect(() => {
    if (translatedData) {
      setTranslationDirty(true);
    }
  }, [data]);

  const handlePrint = async () => {
    if (isPrinting) return;
    setIsPrinting(true);

    try {
      if (view !== 'preview') {
        setView('preview');
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const element = document.querySelector('.resume-print-root') as HTMLElement;
      if (!element) {
        throw new Error('未找到简历预览区域。');
      }

      const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map(node => node.outerHTML)
        .join('\n');

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const printDocument = iframe.contentDocument;
      const printWindow = iframe.contentWindow;
      if (!printDocument || !printWindow) {
        document.body.removeChild(iframe);
        throw new Error('无法创建打印上下文。');
      }

      printDocument.open();
      printDocument.write(`
        <!doctype html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>${(isEnglishMode ? translatedData : data)?.candidateInfo.name || 'resume'}</title>
            ${styles}
            <style>
              body { margin: 0; padding: 24px; background: #f4f4f5; }
              .resume-container { margin: 0 auto !important; box-shadow: none !important; }
              @media print {
                body { padding: 0; background: white; }
              }
            </style>
          </head>
          <body>${element.outerHTML}</body>
        </html>
      `);
      printDocument.close();

      await new Promise(resolve => {
        iframe.onload = resolve;
        setTimeout(resolve, 300);
      });

      printWindow.focus();
      printWindow.print();

      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    } catch (error) {
      console.error('PDF generation failed:', error);
      alert(error instanceof Error ? `导出 PDF 失败：${error.message}` : '导出 PDF 失败，请重试。');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleTranslateToEnglish = async () => {
    if (isTranslating) return;

    if (isEnglishMode && translatedData && !translationDirty) {
      setIsEnglishMode(false);
      return;
    }

    if (translatedData && !translationDirty) {
      setIsEnglishMode(true);
      return;
    }

    setIsTranslating(true);
    try {
      const translationPayload = prepareDataForTranslation(data);
      const responseText = await requestChatCompletion([
        {
          role: 'user',
          content: `你是一个专业的简历翻译专家。请把下面这份简历 JSON 翻译成英文。要求：
1. 输出必须是合法 JSON。
2. 结构与输入完全一致。
3. 不要翻译 id 字段。
4. 要翻译所有可读中文字段值，包括姓名、求职岗位、院校专业、各类描述文本等。
5. 不要输出任何解释，只返回 JSON。

数据：${JSON.stringify(translationPayload)}`
        }
      ]);

      const translated = extractJson(responseText) as ResumeData;
      setTranslatedData({
        ...translated,
        candidateInfo: {
          ...translated.candidateInfo,
          photo: data.candidateInfo.photo,
        },
        theme: data.theme,
        styleReference: data.styleReference,
      });
      setIsEnglishMode(true);
      setTranslationDirty(false);
    } catch (error) {
      console.error("Translation failed:", error);
      alert(error instanceof Error ? `翻译失败：${error.message}` : "翻译失败，请重试。");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleExportLongImage = async () => {
    if (isExportingImage) return;
    setIsExportingImage(true);

    let wrapper: HTMLDivElement | null = null;

    try {
      if (view !== 'preview') {
        setView('preview');
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const element = document.querySelector('.resume-print-root') as HTMLElement;
      if (!element) {
        throw new Error('未找到简历预览区域。');
      }

      const snapshot = buildSanitizedSnapshot(element);
      wrapper = snapshot.wrapper;
      document.body.appendChild(wrapper);
      await exportSnapshotAsJpeg(
        snapshot.clonedRoot,
        `${(isEnglishMode ? translatedData : data)?.candidateInfo.name || 'resume'}-long.jpg`
      );
    } catch (error) {
      console.error('Long image export failed:', error);
      alert(error instanceof Error ? `导出长图失败：${error.message}` : '导出长图失败，请重试。');
    } finally {
      if (wrapper && document.body.contains(wrapper)) {
        document.body.removeChild(wrapper);
      }
      setIsExportingImage(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      {/* Navigation Bar */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-200 px-4 py-3 no-print">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <FileText size={18} />
            </div>
            <span className="font-bold text-zinc-900 hidden sm:inline">AI 简历生成器</span>
          </div>

          <div className="flex items-center gap-2 bg-zinc-100 p-1 rounded-lg">
            <button
              onClick={() => setView('edit')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                view === 'edit' ? 'bg-white text-indigo-600 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Edit3 size={16} />
              <span>填写信息</span>
            </button>
            <button
              onClick={() => setView('preview')}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                view === 'preview' ? 'bg-white text-indigo-600 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Eye size={16} />
              <span>预览简历</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {view === 'preview' && (
              <div className="hidden md:flex items-center gap-2">
                <button
                  onClick={() => setPreviewLayout(prev => prev === 'continuous' ? 'paged' : 'continuous')}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${previewLayout === 'paged' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'}`}
                >
                  {previewLayout === 'paged' ? '连续预览' : 'A4 分页'}
                </button>
                <button
                  onClick={() => setCompactMode(prev => !prev)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${compactMode ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'}`}
                >
                  {compactMode ? '标准模式' : '紧凑模式'}
                </button>
              </div>
            )}
            <button
              onClick={handleTranslateToEnglish}
              disabled={isTranslating}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                isEnglishMode 
                  ? 'bg-amber-100 text-amber-700 border border-amber-200' 
                  : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              <Globe size={16} className={isTranslating ? 'animate-spin' : ''} />
              <span>
                {isTranslating
                  ? '翻译中...'
                  : isEnglishMode && translatedData && !translationDirty
                    ? '切回中文版'
                    : translatedData && translationDirty
                      ? '更新英文简历'
                      : '生成英文简历'}
              </span>
            </button>
            <button
              onClick={handleExportLongImage}
              disabled={isExportingImage}
              className="hidden sm:flex items-center gap-2 bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download size={16} className={isExportingImage ? 'animate-bounce' : ''} />
              <span>{isExportingImage ? '生成中...' : '导出长图'}</span>
            </button>
            <button
              onClick={handleExportWord}
              className="hidden sm:flex items-center gap-2 bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 px-4 py-2 rounded-lg text-sm font-medium transition-all"
            >
              <FileText size={16} />
              <span>导出 Word</span>
            </button>
            <button
              onClick={handlePrint}
              disabled={isPrinting}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all active:scale-95 shadow-md shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download size={16} className={isPrinting ? 'animate-bounce' : ''} />
              <span className="hidden xs:inline">{isPrinting ? '准备中...' : '导出 PDF'}</span>
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {view === 'edit' ? (
            <motion.div
              key="edit"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-3xl mx-auto"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-zinc-900">完善个人信息</h2>
                <p className="text-zinc-500">请填写以下信息，未填写的项将不会在简历中显示。</p>
              </div>
              <ResumeForm 
                data={data} 
                onChange={setData} 
                aiConfig={aiConfig}
                onAiConfigChange={updateAiConfig}
                onAiProviderChange={applyAiPreset}
                onTraditionalParse={handleTraditionalParse}
                onParse={handleParse}
                onAnalyzeStyle={handleAnalyzeStyle}
                onAnalyzeStyleText={handleAnalyzeStyleText}
                onPolish={handlePolish}
                isTraditionalParsing={isTraditionalParsing}
                isParsing={isParsing}
                isAnalyzing={isAnalyzing}
                isPolishing={isPolishing}
              />
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
            >
              <ResumePreview
                data={isEnglishMode && translatedData ? translatedData : data}
                isEnglish={isEnglishMode}
                previewLayout={previewLayout}
                compact={compactMode}
                appUrl={SHARE_ENTRY_ENABLED && typeof window !== 'undefined' ? window.location.href : undefined}
                translationStale={isEnglishMode && translationDirty}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* AI Polishing Modal */}
      <AnimatePresence>
        {polishResult && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
                    <Sparkles size={18} />
                  </div>
                  <h3 className="text-lg font-bold text-zinc-900">AI 智能润色</h3>
                </div>
                <button onClick={() => setPolishResult(null)} className="text-zinc-400 hover:text-zinc-600">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold text-zinc-400 uppercase mb-2">原文</label>
                  <div className="p-4 bg-zinc-50 rounded-xl text-sm text-zinc-600 h-64 overflow-y-auto border border-zinc-100">
                    {polishResult.original}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-400 uppercase mb-2">AI 润色后 (SMART原则)</label>
                  <div className="p-4 bg-indigo-50/30 rounded-xl text-sm text-zinc-900 h-64 overflow-y-auto border border-indigo-100">
                    {polishResult.polished}
                  </div>
                </div>
              </div>
              
              <div className="p-6 bg-zinc-50 flex items-center justify-end gap-3">
                <button
                  onClick={() => setPolishResult(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-600 hover:text-zinc-900"
                >
                  取消
                </button>
                <button
                  onClick={applyPolish}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                >
                  采用润色结果
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
