import React, { useState, useRef } from 'react';
import { 
  User, GraduationCap, School, Briefcase, FolderGit2, 
  FileText, Trophy, Award as AwardIcon, Lightbulb, 
  Code, Cpu, Plus, Trash2, ChevronDown, ChevronUp,
  Image as ImageIcon, Upload, Sparkles, Link as LinkIcon, Save, Settings2, KeyRound, Bot, ScanText
} from 'lucide-react';
import { AIConfig, ResumeData, Education, Internship, ProjectExperience, Paper, Competition, Award, Patent, SoftwareCopyright, CampusExperience } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { buildDateRange, buildSingleDate } from '../utils/date';

interface Props {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  aiConfig: AIConfig;
  onAiConfigChange: (fields: Partial<AIConfig>) => void;
  onAiProviderChange: (provider: AIConfig['provider']) => void;
  onTraditionalParse: (file: File) => Promise<void>;
  onParse: (file: File) => Promise<void>;
  onAnalyzeStyle: (file?: File, url?: string) => Promise<void>;
  onAnalyzeStyleText: (prompt: string) => Promise<void>;
  onPolish: (text: string, fieldId: string) => Promise<void>;
  isTraditionalParsing: boolean;
  isParsing: boolean;
  isAnalyzing: boolean;
  isPolishing: string | null;
}

export default function ResumeForm({ data, onChange, aiConfig, onAiConfigChange, onAiProviderChange, onTraditionalParse, onParse, onAnalyzeStyle, onAnalyzeStyleText, onPolish, isTraditionalParsing, isParsing, isAnalyzing, isPolishing }: Props) {
  const [activeSection, setActiveSection] = useState<string>('candidate');
  const [toolSections, setToolSections] = useState({
    aiConfig: false,
    traditionalParse: false,
    aiParse: false,
    style: false,
  });
  const photoInputRef = useRef<HTMLInputElement>(null);
  const traditionalResumeInputRef = useRef<HTMLInputElement>(null);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const styleInputRef = useRef<HTMLInputElement>(null);
  const stylePromptRef = useRef<HTMLTextAreaElement>(null);

  const updateCandidate = (fields: Partial<ResumeData['candidateInfo']>) => {
    onChange({ ...data, candidateInfo: { ...data.candidateInfo, ...fields } });
  };

  const updateSkills = (fields: Partial<ResumeData['skills']>) => {
    onChange({ ...data, skills: { ...data.skills, ...fields } });
  };

  const addListItem = <K extends keyof ResumeData>(key: K, newItem: any) => {
    onChange({ ...data, [key]: [...(data[key] as any[]), newItem] });
  };

  const removeListItem = <K extends keyof ResumeData>(key: K, id: string) => {
    onChange({ ...data, [key]: (data[key] as any[]).filter(item => item.id !== id) });
  };

  const updateListItem = <K extends keyof ResumeData>(key: K, id: string, fields: any) => {
    onChange({
      ...data,
      [key]: (data[key] as any[]).map(item => item.id === id ? { ...item, ...fields } : item)
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        updateCandidate({ photo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTraditionalResumeParse = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onTraditionalParse(file);
  };

  const handleResumeParse = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onParse(file);
  };

  const handleStyleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onAnalyzeStyle(file);
  };

  const SectionHeader = ({ id, title, icon: Icon }: { id: string, title: string, icon: any }) => (
    <button
      onClick={() => setActiveSection(activeSection === id ? '' : id)}
      className={`w-full flex items-center justify-between p-4 rounded-lg transition-all ${
        activeSection === id ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-white hover:bg-zinc-50 border-zinc-200'
      } border mb-2`}
    >
      <div className="flex items-center gap-3">
        <Icon size={20} />
        <span className="font-medium">{title}</span>
      </div>
      {activeSection === id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
    </button>
  );

  const toggleToolSection = (key: keyof typeof toolSections) => {
    setToolSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const ToolPanel = ({
    sectionKey,
    title,
    subtitle,
    icon: Icon,
    badge,
    children,
  }: {
    sectionKey: keyof typeof toolSections;
    title: string;
    subtitle: string;
    icon: any;
    badge?: string;
    children: React.ReactNode;
  }) => (
    <div className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => toggleToolSection(sectionKey)}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-900 text-white flex items-center justify-center">
            <Icon size={18} />
          </div>
          <div>
            <div className="font-semibold text-zinc-900">{title}</div>
            <div className="text-xs text-zinc-500">{subtitle}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {badge && <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-600">{badge}</span>}
          {toolSections[sectionKey] ? <ChevronUp size={18} className="text-zinc-500" /> : <ChevronDown size={18} className="text-zinc-500" />}
        </div>
      </button>
      <AnimatePresence initial={false}>
        {toolSections[sectionKey] && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t border-zinc-100 p-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  const DateModeToggle = ({ checked, onChange, label }: { checked?: boolean; onChange: () => void; label: string }) => (
    <div className="col-span-full flex items-center justify-between rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2">
      <span className="text-xs font-medium text-zinc-600">{label}</span>
      <button
        type="button"
        onClick={onChange}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${checked ? 'bg-indigo-600' : 'bg-zinc-300'}`}
      >
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : 'translate-x-1'}`} />
      </button>
    </div>
  );

  const DateRangeInputs = ({
    startDate,
    endDate,
    onStartDateChange,
    onEndDateChange,
  }: {
    startDate?: string;
    endDate?: string;
    onStartDateChange: (value: string) => void;
    onEndDateChange: (value: string) => void;
  }) => {
    const years = Array.from({ length: 71 }, (_, i) => String(1970 + i));
    const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
    const getParts = (value?: string) => {
      const [year = '', month = '', day = ''] = (value || '').split('-');
      return { year, month, day };
    };
    const buildPartialDate = (year: string, month: string, day: string) => {
      if (!year && !month && !day) return '';
      if (!year) return '';
      if (!month) return year;
      if (!day) return `${year}-${month}`;
      return `${year}-${month}-${day}`;
    };
    const buildValue = (current: string | undefined, part: 'year' | 'month' | 'day', next: string) => {
      const currentParts = getParts(current);
      const year = part === 'year' ? next : currentParts.year;
      const month = part === 'month' ? next : currentParts.month;
      let day = part === 'day' ? next : currentParts.day;

      if (!year) {
        return '';
      }

      if (!month) {
        return buildPartialDate(year, '', '');
      }

      const maxDays = new Date(Number(year), Number(month), 0).getDate();
      if (day) {
        day = String(Math.min(Number(day), maxDays)).padStart(2, '0');
      }

      return buildPartialDate(year, month, day);
    };
    const start = getParts(startDate);
    const end = getParts(endDate);
    const startDays = start.year && start.month ? new Date(Number(start.year), Number(start.month), 0).getDate() : 31;
    const endDays = end.year && end.month ? new Date(Number(end.year), Number(end.month), 0).getDate() : 31;

    return (
      <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-xs font-medium text-zinc-500">开始日期</label>
          <div className="grid grid-cols-3 gap-2">
            <select value={start.year} onChange={e => onStartDateChange(buildValue(startDate, 'year', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
              <option value="">年份</option>
              {years.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
            <select value={start.month} onChange={e => onStartDateChange(buildValue(startDate, 'month', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
              <option value="">月份</option>
              {months.map(month => <option key={month} value={month}>{Number(month)}月</option>)}
            </select>
            <select value={start.day} onChange={e => onStartDateChange(buildValue(startDate, 'day', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
              <option value="">日期</option>
              {Array.from({ length: startDays }, (_, i) => String(i + 1).padStart(2, '0')).map(day => <option key={day} value={day}>{Number(day)}日</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <label className="block text-xs font-medium text-zinc-500">结束日期</label>
          <div className="grid grid-cols-3 gap-2">
            <select value={end.year} onChange={e => onEndDateChange(buildValue(endDate, 'year', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
              <option value="">年份</option>
              {years.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
            <select value={end.month} onChange={e => onEndDateChange(buildValue(endDate, 'month', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
              <option value="">月份</option>
              {months.map(month => <option key={month} value={month}>{Number(month)}月</option>)}
            </select>
            <select value={end.day} onChange={e => onEndDateChange(buildValue(endDate, 'day', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
              <option value="">日期</option>
              {Array.from({ length: endDays }, (_, i) => String(i + 1).padStart(2, '0')).map(day => <option key={day} value={day}>{Number(day)}日</option>)}
            </select>
          </div>
        </div>
        <div className="md:col-span-2 text-xs text-zinc-500">预览显示：{buildDateRange(startDate, endDate, '') || '未设置'}</div>
      </div>
    );
  };

  const SingleDateInput = ({
    exactDate,
    onChange,
  }: {
    exactDate?: string;
    onChange: (value: string) => void;
  }) => {
    const years = Array.from({ length: 71 }, (_, i) => String(1970 + i));
    const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
    const [year = '', month = '', day = ''] = (exactDate || '').split('-');
    const buildPartialDate = (nextYear: string, nextMonth: string, nextDay: string) => {
      if (!nextYear && !nextMonth && !nextDay) return '';
      if (!nextYear) return '';
      if (!nextMonth) return nextYear;
      if (!nextDay) return `${nextYear}-${nextMonth}`;
      return `${nextYear}-${nextMonth}-${nextDay}`;
    };
    const maxDays = year && month ? new Date(Number(year), Number(month), 0).getDate() : 31;
    const buildValue = (part: 'year' | 'month' | 'day', next: string) => {
      const nextYear = part === 'year' ? next : year;
      const nextMonth = part === 'month' ? next : month;
      let nextDay = part === 'day' ? next : day;

      if (!nextYear) {
        return '';
      }

      if (!nextMonth) {
        return buildPartialDate(nextYear, '', '');
      }

      if (nextDay) {
        nextDay = String(Math.min(Number(nextDay), new Date(Number(nextYear), Number(nextMonth), 0).getDate())).padStart(2, '0');
      }

      return buildPartialDate(nextYear, nextMonth, nextDay);
    };

    return (
      <div className="col-span-full">
        <label className="block text-xs font-medium text-zinc-500 mb-1">具体日期</label>
        <div className="grid grid-cols-3 gap-2">
          <select value={year} onChange={e => onChange(buildValue('year', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
            <option value="">年份</option>
            {years.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={month} onChange={e => onChange(buildValue('month', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
            <option value="">月份</option>
            {months.map(item => <option key={item} value={item}>{Number(item)}月</option>)}
          </select>
          <select value={day} onChange={e => onChange(buildValue('day', e.target.value))} className="w-full p-2 text-sm border border-zinc-300 rounded">
            <option value="">日期</option>
            {Array.from({ length: maxDays }, (_, i) => String(i + 1).padStart(2, '0')).map(item => <option key={item} value={item}>{Number(item)}日</option>)}
          </select>
        </div>
        <div className="mt-1 text-xs text-zinc-500">预览显示：{buildSingleDate(exactDate, '') || '未设置'}</div>
      </div>
    );
  };

  return (
    <div className="space-y-4 pb-20">
      {/* AI 功能区 */}
      <div className="space-y-4 mb-8">
        <ToolPanel
          sectionKey="aiConfig"
          title="AI 接口设置"
          subtitle="配置兼容 OpenAI 的模型接口"
          icon={Settings2}
          badge={aiConfig.supportsVision ? '视觉模型' : '文本模型'}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">供应商预设</label>
              <select
                value={aiConfig.provider}
                onChange={e => onAiProviderChange(e.target.value as AIConfig['provider'])}
                className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="gemini">Gemini</option>
                <option value="doubao">豆包 / 火山方舟</option>
                <option value="deepseek">DeepSeek</option>
                <option value="custom">自定义兼容接口</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">模型名称</label>
              <div className="relative">
                <Bot size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={aiConfig.model}
                  onChange={e => onAiConfigChange({ model: e.target.value })}
                  placeholder="例如：gemini-2.5-flash / deepseek-chat / 你的 endpoint model"
                  className="w-full p-2 pl-9 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-zinc-700 mb-1">Base URL</label>
              <input
                type="text"
                value={aiConfig.baseUrl}
                onChange={e => onAiConfigChange({ baseUrl: e.target.value })}
                placeholder="例如：https://api.deepseek.com/v1"
                className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <p className="mt-1 text-xs text-zinc-500">会自动拼接为 `/chat/completions`。如果你填了完整接口地址，也会自动兼容。</p>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-zinc-700 mb-1">API Key</label>
              <div className="relative">
                <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="password"
                  value={aiConfig.apiKey}
                  onChange={e => onAiConfigChange({ apiKey: e.target.value })}
                  placeholder="输入你自己的 API Key"
                  className="w-full p-2 pl-9 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>
            <div className="md:col-span-2 flex items-center justify-between rounded-xl bg-zinc-50 border border-zinc-200 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-zinc-800">视觉能力</p>
                <p className="text-xs text-zinc-500">图片简历解析和风格参考依赖视觉模型。DeepSeek 默认预设为关闭。</p>
              </div>
              <button
                type="button"
                onClick={() => onAiConfigChange({ supportsVision: !aiConfig.supportsVision })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${aiConfig.supportsVision ? 'bg-indigo-600' : 'bg-zinc-300'}`}
                aria-label="切换视觉能力"
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${aiConfig.supportsVision ? 'translate-x-5' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>
        </ToolPanel>

        <ToolPanel
          sectionKey="traditionalParse"
          title="传统文本解析"
          subtitle="本地读取 PDF / DOCX 文本并规则预填"
          icon={ScanText}
          badge="无需 AI"
        >
          <p className="text-zinc-500 text-sm mb-4">本地读取 `PDF / DOCX` 文本并用规则自动预填，不调用 AI。</p>
          <input type="file" ref={traditionalResumeInputRef} onChange={handleTraditionalResumeParse} className="hidden" accept=".pdf,.docx" />
          <button
            onClick={() => traditionalResumeInputRef.current?.click()}
            disabled={isTraditionalParsing}
            className="w-full py-2 bg-zinc-900 text-white rounded-xl font-bold hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isTraditionalParsing ? '解析中...' : <><Upload size={18} /> 上传 PDF / DOCX</>}
          </button>
        </ToolPanel>

        <ToolPanel
          sectionKey="aiParse"
          title="AI 简历解析"
          subtitle="支持 PDF / DOCX / 图片并可选 SMART 润色"
          icon={Sparkles}
          badge="需要 API"
        >
          <p className="text-zinc-500 text-sm mb-4">支持 `Word / PDF / 图片`，使用你自己的 API 做结构化提取，可选自动润色描述。</p>
          <div className="mb-4 flex items-center justify-between rounded-xl bg-indigo-50 border border-indigo-100 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-indigo-900">自动润色</p>
              <p className="text-xs text-indigo-700">开启后，在 AI 提取简历时会同步按 SMART 原则润色描述性文字；关闭则只做信息提取。</p>
            </div>
            <button
              type="button"
              onClick={() => onAiConfigChange({ autoPolishDescriptions: !aiConfig.autoPolishDescriptions })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${aiConfig.autoPolishDescriptions ? 'bg-indigo-600' : 'bg-zinc-300'}`}
              aria-label="切换自动润色"
            >
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${aiConfig.autoPolishDescriptions ? 'translate-x-5' : 'translate-x-1'}`} />
            </button>
          </div>
          <input type="file" ref={resumeInputRef} onChange={handleResumeParse} className="hidden" accept=".pdf,.docx,image/*" />
          <button 
            onClick={() => resumeInputRef.current?.click()}
            disabled={isParsing}
            className="w-full py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isParsing ? '解析中...' : <><Upload size={18} /> 上传并解析</>}
          </button>
        </ToolPanel>

        <ToolPanel
          sectionKey="style"
          title="风格渲染参考"
          subtitle="支持图片参考或文字描述生成风格"
          icon={ImageIcon}
          badge="主题生成"
        >
          <p className="text-zinc-400 text-xs mb-4">可通过图片参考或文字描述生成简历主题。图片模式要求视觉模型，文字模式只需普通文本模型。</p>
          <div className="space-y-4">
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
              <div>
                <h4 className="font-semibold text-sm text-white">方式一：图片解析</h4>
                <p className="text-zinc-400 text-xs mt-1">上传参考图或输入网页链接，提取配色、字体和圆角风格。</p>
              </div>
            <input type="file" ref={styleInputRef} onChange={handleStyleUpload} className="hidden" accept="image/*,.pdf" />
            <button 
              onClick={() => styleInputRef.current?.click()}
              disabled={isAnalyzing || !aiConfig.supportsVision}
              className="w-full py-2 bg-zinc-800 text-white rounded-xl font-bold hover:bg-zinc-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isAnalyzing ? '分析中...' : !aiConfig.supportsVision ? '当前模型不支持视觉' : <><Upload size={18} /> 上传参考图</>}
            </button>
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="输入网页链接..." 
                className="flex-1 bg-zinc-800 border-none rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                onBlur={(e) => e.target.value && onAnalyzeStyle(undefined, e.target.value)}
              />
            </div>
            </div>
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
              <div>
                <h4 className="font-semibold text-sm text-white">方式二：文字描述</h4>
                <p className="text-zinc-400 text-xs mt-1">直接描述你想要的风格，例如“极简黑白、金融感、细边框、思源黑体”。</p>
              </div>
              <textarea
                ref={stylePromptRef}
                placeholder="例如：我想要苹果官网风格，留白多，黑白灰主色，标题粗体，模块边界弱化。支持中文描述。"
                className="w-full bg-zinc-800 text-white placeholder:text-zinc-400 border-none rounded-xl px-4 py-3 text-sm h-28 focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
              />
              <button
                onClick={() => {
                  const prompt = stylePromptRef.current?.value.trim() || '';
                  if (!prompt) return;
                  onAnalyzeStyleText(prompt);
                }}
                disabled={isAnalyzing}
                className="w-full py-2 bg-emerald-500 text-zinc-950 rounded-xl font-bold hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isAnalyzing ? '生成中...' : '根据文字生成风格'}
              </button>
            </div>
          </div>
        </ToolPanel>
      </div>

      {/* 1. 候选人信息 */}
      <section>
        <SectionHeader id="candidate" title="一、候选人信息" icon={User} />
        <AnimatePresence>
          {activeSection === 'candidate' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="col-span-full flex items-center gap-6 p-4 bg-zinc-50 rounded-xl border border-zinc-100">
                  <div 
                    onClick={() => photoInputRef.current?.click()}
                    className="w-24 h-32 bg-zinc-200 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-300 transition-colors overflow-hidden border-2 border-dashed border-zinc-300"
                  >
                    {data.candidateInfo.photo ? (
                      <img src={data.candidateInfo.photo} className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <ImageIcon size={24} className="text-zinc-400 mb-1" />
                        <span className="text-[10px] text-zinc-500">点击上传照片</span>
                      </>
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-zinc-800 mb-1">个人照片</h4>
                    <p className="text-xs text-zinc-500 mb-3">支持 JPG, PNG 格式。建议使用证件照或职业照。</p>
                    <input type="file" ref={photoInputRef} onChange={handlePhotoUpload} className="hidden" accept="image/*" />
                    <button 
                      onClick={() => photoInputRef.current?.click()}
                      className="px-4 py-1.5 bg-white border border-zinc-200 rounded-lg text-sm font-medium hover:bg-zinc-50 transition-colors"
                    >
                      更换照片
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">姓名</label>
                  <input
                    type="text"
                    value={data.candidateInfo.name || ''}
                    onChange={e => updateCandidate({ name: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">性别</label>
                  <select
                    value={data.candidateInfo.gender || ''}
                    onChange={e => updateCandidate({ gender: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">请选择</option>
                    <option value="男">男</option>
                    <option value="女">女</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">年龄</label>
                  <input
                    type="text"
                    value={data.candidateInfo.age || ''}
                    onChange={e => updateCandidate({ age: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="例如 25"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">政治面貌</label>
                  <input
                    type="text"
                    value={data.candidateInfo.politicalStatus || ''}
                    onChange={e => updateCandidate({ politicalStatus: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="例如 中共党员 / 共青团员"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">手机号</label>
                  <input
                    type="tel"
                    value={data.candidateInfo.phone || ''}
                    onChange={e => updateCandidate({ phone: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">邮箱</label>
                  <input
                    type="email"
                    value={data.candidateInfo.email || ''}
                    onChange={e => updateCandidate({ email: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">籍贯</label>
                  <input
                    type="text"
                    value={data.candidateInfo.hometown || ''}
                    onChange={e => updateCandidate({ hometown: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">现居地</label>
                  <input
                    type="text"
                    value={data.candidateInfo.currentLocation || ''}
                    onChange={e => updateCandidate({ currentLocation: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">民族</label>
                  <input
                    type="text"
                    value={data.candidateInfo.ethnicity || ''}
                    onChange={e => updateCandidate({ ethnicity: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  {data.candidateInfo.graduationDateMode ? (
                    <SingleDateInput
                      exactDate={data.candidateInfo.graduationDate}
                      onChange={value => updateCandidate({ graduationDate: value })}
                    />
                  ) : (
                    <>
                      <label className="block text-sm font-medium text-zinc-700 mb-1">毕业年份</label>
                      <select
                        value={data.candidateInfo.graduationYear || ''}
                        onChange={e => updateCandidate({ graduationYear: e.target.value })}
                        className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        <option value="">请选择</option>
                        {Array.from({ length: 15 }, (_, i) => 2020 + i).map(year => (
                          <option key={year} value={year}>{year}年</option>
                        ))}
                      </select>
                    </>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">最高学历</label>
                  <select
                    value={data.candidateInfo.highestDegree || ''}
                    onChange={e => updateCandidate({ highestDegree: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">请选择</option>
                    <option value="博士">博士</option>
                    <option value="硕士">硕士</option>
                    <option value="本科">本科</option>
                    <option value="大专">大专</option>
                    <option value="高中">高中</option>
                    <option value="其他">其他</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">期望月薪</label>
                  <input
                    type="text"
                    value={data.candidateInfo.expectedSalary || ''}
                    onChange={e => updateCandidate({ expectedSalary: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="例如 15k-20k"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">预计到岗时间</label>
                  <input
                    type="text"
                    value={data.candidateInfo.availableDate || ''}
                    onChange={e => updateCandidate({ availableDate: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="例如 一周内 / 2026-04-01"
                  />
                </div>
                <div className="col-span-full">
                  <DateModeToggle
                    checked={data.candidateInfo.graduationDateMode}
                    onChange={() => updateCandidate({ graduationDateMode: !data.candidateInfo.graduationDateMode })}
                    label="毕业时间按具体日期填写"
                  />
                </div>
                <div className="col-span-full">
                  <label className="block text-sm font-medium text-zinc-700 mb-1">最近毕业专利</label>
                  <input
                    type="text"
                    value={data.candidateInfo.recentPatent || ''}
                    onChange={e => updateCandidate({ recentPatent: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">意向岗位 1</label>
                  <input
                    type="text"
                    value={data.candidateInfo.intentPosition1 || ''}
                    onChange={e => updateCandidate({ intentPosition1: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">意向岗位 2</label>
                  <input
                    type="text"
                    value={data.candidateInfo.intentPosition2 || ''}
                    onChange={e => updateCandidate({ intentPosition2: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">意向地 1</label>
                  <input
                    type="text"
                    value={data.candidateInfo.intentLocation1 || ''}
                    onChange={e => updateCandidate({ intentLocation1: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">意向地 2</label>
                  <input
                    type="text"
                    value={data.candidateInfo.intentLocation2 || ''}
                    onChange={e => updateCandidate({ intentLocation2: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="col-span-full">
                  <label className="block text-sm font-medium text-zinc-700 mb-1">兴趣爱好</label>
                  <textarea
                    value={data.candidateInfo.hobbies || ''}
                    onChange={e => updateCandidate({ hobbies: e.target.value })}
                    className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none h-20"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 2. 教育背景 */}
      <section>
        <SectionHeader id="education" title="二、教育背景" icon={GraduationCap} />
        <AnimatePresence>
          {activeSection === 'education' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.education.map((edu) => (
                  <div key={edu.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative group">
                    <button onClick={() => removeListItem('education', edu.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500 transition-colors">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <DateModeToggle
                        checked={edu.dateMode}
                        onChange={() => updateListItem('education', edu.id, { dateMode: !edu.dateMode })}
                        label="就读时间按具体日期填写"
                      />
                      {edu.dateMode ? (
                        <DateRangeInputs
                          startDate={edu.startDate}
                          endDate={edu.endDate}
                          onStartDateChange={value => updateListItem('education', edu.id, { startDate: value })}
                          onEndDateChange={value => updateListItem('education', edu.id, { endDate: value })}
                        />
                      ) : (
                        <div>
                          <label className="block text-xs font-medium text-zinc-500 mb-1">就读时间</label>
                          <input type="text" value={edu.timeRange || ''} onChange={e => updateListItem('education', edu.id, { timeRange: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" placeholder="2018.09 - 2022.06" />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">学校名称</label>
                        <input type="text" value={edu.school || ''} onChange={e => updateListItem('education', edu.id, { school: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">学院/系</label>
                        <input type="text" value={edu.department || ''} onChange={e => updateListItem('education', edu.id, { department: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">专业名称</label>
                        <input type="text" value={edu.major || ''} onChange={e => updateListItem('education', edu.id, { major: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">学历</label>
                        <select value={edu.degree || ''} onChange={e => updateListItem('education', edu.id, { degree: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none">
                          <option value="">请选择</option>
                          <option value="博士">博士</option>
                          <option value="硕士">硕士</option>
                          <option value="本科">本科</option>
                          <option value="大专">大专</option>
                          <option value="其他">其他</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">学历类型</label>
                        <select value={edu.degreeType || ''} onChange={e => updateListItem('education', edu.id, { degreeType: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none">
                          <option value="">请选择</option>
                          <option value="普通高等教育">普通高等教育</option>
                          <option value="成人高等教育">成人高等教育</option>
                          <option value="自学考试">自学考试</option>
                          <option value="网络教育">网络教育</option>
                          <option value="其他">其他</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">学习形式</label>
                        <select value={edu.studyForm || ''} onChange={e => updateListItem('education', edu.id, { studyForm: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none">
                          <option value="">请选择</option>
                          <option value="全日制">全日制</option>
                          <option value="非全日制">非全日制</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">实验室名称</label>
                        <input type="text" value={edu.labName || ''} onChange={e => updateListItem('education', edu.id, { labName: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">导师姓名</label>
                        <input type="text" value={edu.tutorName || ''} onChange={e => updateListItem('education', edu.id, { tutorName: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                      </div>
                      <div className="col-span-full">
                        <label className="block text-xs font-medium text-zinc-500 mb-1">研究方向</label>
                        <input type="text" value={edu.researchDirection || ''} onChange={e => updateListItem('education', edu.id, { researchDirection: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">成绩排名</label>
                        <input type="text" value={edu.rank || ''} onChange={e => updateListItem('education', edu.id, { rank: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" placeholder="前 5%" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-zinc-500 mb-1">GPA 分数</label>
                          <input type="text" value={edu.gpaScore || ''} onChange={e => updateListItem('education', edu.id, { gpaScore: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-500 mb-1">GPA 总分</label>
                          <input type="text" value={edu.gpaTotal || ''} onChange={e => updateListItem('education', edu.id, { gpaTotal: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded focus:ring-1 focus:ring-indigo-500 outline-none" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <button onClick={() => addListItem('education', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加教育经历
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 3. 校园经历 */}
      <section>
        <SectionHeader id="campus" title="三、校园经历" icon={School} />
        <AnimatePresence>
          {activeSection === 'campus' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.campusExperience.map((exp) => (
                  <div key={exp.id} className="relative group">
                    <textarea value={exp.description || ''} onChange={e => updateListItem('campusExperience', exp.id, { description: e.target.value })} className="w-full p-3 text-sm border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none h-32 pr-12" placeholder="描述校园工作经历及成果..." />
                    <div className="absolute top-2 right-2 flex flex-col gap-2">
                      <button onClick={() => removeListItem('campusExperience', exp.id)} className="text-zinc-400 hover:text-red-500 p-1">
                        <Trash2 size={16} />
                      </button>
                      <button 
                        onClick={() => onPolish(exp.description || '', `campus-${exp.id}`)}
                        disabled={isPolishing === `campus-${exp.id}`}
                        className="text-indigo-400 hover:text-indigo-600 p-1 disabled:opacity-50"
                        title="AI 润色 (SMART 原则)"
                      >
                        <Sparkles size={16} className={isPolishing === `campus-${exp.id}` ? 'animate-spin' : ''} />
                      </button>
                    </div>
                  </div>
                ))}
                <button onClick={() => addListItem('campusExperience', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加校园经历
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 4. 工作/实习经历 */}
      <section>
        <SectionHeader id="internship" title="四、工作/实习经历" icon={Briefcase} />
        <AnimatePresence>
          {activeSection === 'internship' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.internships.map((item) => (
                  <div key={item.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative">
                    <button onClick={() => removeListItem('internships', item.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <DateModeToggle
                        checked={item.dateMode}
                        onChange={() => updateListItem('internships', item.id, { dateMode: !item.dateMode })}
                        label="工作/实习时间按具体日期填写"
                      />
                      {item.dateMode ? (
                        <DateRangeInputs
                          startDate={item.startDate}
                          endDate={item.endDate}
                          onStartDateChange={value => updateListItem('internships', item.id, { startDate: value })}
                          onEndDateChange={value => updateListItem('internships', item.id, { endDate: value })}
                        />
                      ) : (
                        <input type="text" value={item.timeRange || ''} onChange={e => updateListItem('internships', item.id, { timeRange: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="起止时间" />
                      )}
                      <input type="text" value={item.company || ''} onChange={e => updateListItem('internships', item.id, { company: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="公司名称" />
                      <input type="text" value={item.position || ''} onChange={e => updateListItem('internships', item.id, { position: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="职位名称" />
                      <input type="text" value={item.skills || ''} onChange={e => updateListItem('internships', item.id, { skills: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="工作/实习使用技能" />
                    </div>
                    <div className="relative">
                      <textarea value={item.description || ''} onChange={e => updateListItem('internships', item.id, { description: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded h-24 pr-10" placeholder="经历描述及成果..." />
                      <button 
                        onClick={() => onPolish(item.description || '', `intern-${item.id}`)}
                        disabled={isPolishing === `intern-${item.id}`}
                        className="absolute bottom-2 right-2 text-indigo-400 hover:text-indigo-600 p-1 disabled:opacity-50"
                        title="AI 润色 (SMART 原则)"
                      >
                        <Sparkles size={16} className={isPolishing === `intern-${item.id}` ? 'animate-spin' : ''} />
                      </button>
                    </div>
                  </div>
                ))}
                <button onClick={() => addListItem('internships', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加工作/实习经历
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 5. 项目经验 */}
      <section>
        <SectionHeader id="projects" title="五、项目经验" icon={FolderGit2} />
        <AnimatePresence>
          {activeSection === 'projects' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.projects.map((item) => (
                  <div key={item.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative">
                    <button onClick={() => removeListItem('projects', item.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <DateModeToggle
                        checked={item.dateMode}
                        onChange={() => updateListItem('projects', item.id, { dateMode: !item.dateMode })}
                        label="项目时间按具体日期填写"
                      />
                      {item.dateMode ? (
                        <DateRangeInputs
                          startDate={item.startDate}
                          endDate={item.endDate}
                          onStartDateChange={value => updateListItem('projects', item.id, { startDate: value })}
                          onEndDateChange={value => updateListItem('projects', item.id, { endDate: value })}
                        />
                      ) : (
                        <input type="text" value={item.timeRange || ''} onChange={e => updateListItem('projects', item.id, { timeRange: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="起止时间" />
                      )}
                      <input type="text" value={item.name || ''} onChange={e => updateListItem('projects', item.id, { name: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="项目名称" />
                      <input type="text" value={item.role || ''} onChange={e => updateListItem('projects', item.id, { role: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded col-span-full" placeholder="项目中职责" />
                    </div>
                    <div className="relative">
                      <textarea value={item.description || ''} onChange={e => updateListItem('projects', item.id, { description: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded h-24 pr-10" placeholder="项目描述及成果..." />
                      <button 
                        onClick={() => onPolish(item.description || '', `project-${item.id}`)}
                        disabled={isPolishing === `project-${item.id}`}
                        className="absolute bottom-2 right-2 text-indigo-400 hover:text-indigo-600 p-1 disabled:opacity-50"
                        title="AI 润色 (SMART 原则)"
                      >
                        <Sparkles size={16} className={isPolishing === `project-${item.id}` ? 'animate-spin' : ''} />
                      </button>
                    </div>
                  </div>
                ))}
                <button onClick={() => addListItem('projects', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加项目经验
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 6. 论文 */}
      <section>
        <SectionHeader id="papers" title="六、论文" icon={FileText} />
        <AnimatePresence>
          {activeSection === 'papers' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.papers.map((item) => (
                  <div key={item.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative">
                    <button onClick={() => removeListItem('papers', item.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <input type="text" value={item.name || ''} onChange={e => updateListItem('papers', item.id, { name: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded col-span-full" placeholder="论文名称" />
                      <DateModeToggle
                        checked={item.dateMode}
                        onChange={() => updateListItem('papers', item.id, { dateMode: !item.dateMode })}
                        label="发表时间按具体日期填写"
                      />
                      {item.dateMode ? (
                        <SingleDateInput exactDate={item.exactDate} onChange={value => updateListItem('papers', item.id, { exactDate: value })} />
                      ) : (
                        <input type="text" value={item.publishTime || ''} onChange={e => updateListItem('papers', item.id, { publishTime: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="发表时间" />
                      )}
                      <input type="text" value={item.type || ''} onChange={e => updateListItem('papers', item.id, { type: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="论文类型" />
                      <input type="text" value={item.authorOrder || ''} onChange={e => updateListItem('papers', item.id, { authorOrder: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="作者顺序" />
                      <input type="text" value={item.link || ''} onChange={e => updateListItem('papers', item.id, { link: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="论文链接" />
                    </div>
                    <textarea value={item.description || ''} onChange={e => updateListItem('papers', item.id, { description: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded h-20" placeholder="论文描述..." />
                  </div>
                ))}
                <button onClick={() => addListItem('papers', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加论文
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 7. 竞赛 */}
      <section>
        <SectionHeader id="competitions" title="七、竞赛" icon={Trophy} />
        <AnimatePresence>
          {activeSection === 'competitions' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.competitions.map((item) => (
                  <div key={item.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative">
                    <button onClick={() => removeListItem('competitions', item.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <DateModeToggle
                        checked={item.dateMode}
                        onChange={() => updateListItem('competitions', item.id, { dateMode: !item.dateMode })}
                        label="竞赛时间按具体日期填写"
                      />
                      {item.dateMode ? (
                        <DateRangeInputs
                          startDate={item.startDate}
                          endDate={item.endDate}
                          onStartDateChange={value => updateListItem('competitions', item.id, { startDate: value })}
                          onEndDateChange={value => updateListItem('competitions', item.id, { endDate: value })}
                        />
                      ) : (
                        <input type="text" value={item.timeRange || ''} onChange={e => updateListItem('competitions', item.id, { timeRange: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="参赛时间" />
                      )}
                      <input type="text" value={item.name || ''} onChange={e => updateListItem('competitions', item.id, { name: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="竞赛名称" />
                      <input type="text" value={item.type || ''} onChange={e => updateListItem('competitions', item.id, { type: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="竞赛类型" />
                      <input type="text" value={item.result || ''} onChange={e => updateListItem('competitions', item.id, { result: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="竞赛成绩" />
                    </div>
                    <textarea value={item.description || ''} onChange={e => updateListItem('competitions', item.id, { description: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded h-20" placeholder="竞赛描述..." />
                  </div>
                ))}
                <button onClick={() => addListItem('competitions', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加竞赛
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 8. 荣誉奖项 */}
      <section>
        <SectionHeader id="awards" title="八、荣誉奖项" icon={AwardIcon} />
        <AnimatePresence>
          {activeSection === 'awards' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.awards.map((item) => (
                  <div key={item.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative">
                    <button onClick={() => removeListItem('awards', item.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <DateModeToggle
                        checked={item.dateMode}
                        onChange={() => updateListItem('awards', item.id, { dateMode: !item.dateMode })}
                        label="获奖时间按具体日期填写"
                      />
                      {item.dateMode ? (
                        <SingleDateInput exactDate={item.exactDate} onChange={value => updateListItem('awards', item.id, { exactDate: value })} />
                      ) : (
                        <input type="text" value={item.time || ''} onChange={e => updateListItem('awards', item.id, { time: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="获奖时间" />
                      )}
                      <input type="text" value={item.name || ''} onChange={e => updateListItem('awards', item.id, { name: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="奖项名称" />
                      <input type="text" value={item.type || ''} onChange={e => updateListItem('awards', item.id, { type: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="奖项类型" />
                      <input type="text" value={item.result || ''} onChange={e => updateListItem('awards', item.id, { result: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="奖项成绩" />
                    </div>
                    <textarea value={item.description || ''} onChange={e => updateListItem('awards', item.id, { description: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded h-20" placeholder="奖项描述..." />
                  </div>
                ))}
                <button onClick={() => addListItem('awards', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加奖项
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 9. 专利 */}
      <section>
        <SectionHeader id="patents" title="九、专利" icon={Lightbulb} />
        <AnimatePresence>
          {activeSection === 'patents' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.patents.map((item) => (
                  <div key={item.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative">
                    <button onClick={() => removeListItem('patents', item.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <input type="text" value={item.name || ''} onChange={e => updateListItem('patents', item.id, { name: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded col-span-full" placeholder="专利名称" />
                      <DateModeToggle
                        checked={item.dateMode}
                        onChange={() => updateListItem('patents', item.id, { dateMode: !item.dateMode })}
                        label="发布时间按具体日期填写"
                      />
                      {item.dateMode ? (
                        <SingleDateInput exactDate={item.exactDate} onChange={value => updateListItem('patents', item.id, { exactDate: value })} />
                      ) : (
                        <input type="text" value={item.publishTime || ''} onChange={e => updateListItem('patents', item.id, { publishTime: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="发布时间" />
                      )}
                      <input type="text" value={item.type || ''} onChange={e => updateListItem('patents', item.id, { type: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="专利类型" />
                      <input type="text" value={item.number || ''} onChange={e => updateListItem('patents', item.id, { number: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded col-span-full" placeholder="专利编号" />
                    </div>
                    <textarea value={item.description || ''} onChange={e => updateListItem('patents', item.id, { description: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded h-20" placeholder="专利描述..." />
                  </div>
                ))}
                <button onClick={() => addListItem('patents', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加专利
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 10. 软件著作权 */}
      <section>
        <SectionHeader id="software" title="十、软件著作权" icon={Cpu} />
        <AnimatePresence>
          {activeSection === 'software' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                {data.softwareCopyrights.map((item) => (
                  <div key={item.id} className="p-4 border border-zinc-100 rounded-lg bg-zinc-50 relative">
                    <button onClick={() => removeListItem('softwareCopyrights', item.id)} className="absolute top-2 right-2 text-zinc-400 hover:text-red-500">
                      <Trash2 size={16} />
                    </button>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <DateModeToggle
                        checked={item.dateMode}
                        onChange={() => updateListItem('softwareCopyrights', item.id, { dateMode: !item.dateMode })}
                        label="著作时间按具体日期填写"
                      />
                      {item.dateMode ? (
                        <SingleDateInput exactDate={item.exactDate} onChange={value => updateListItem('softwareCopyrights', item.id, { exactDate: value })} />
                      ) : (
                        <input type="text" value={item.time || ''} onChange={e => updateListItem('softwareCopyrights', item.id, { time: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="著作时间" />
                      )}
                      <input type="text" value={item.name || ''} onChange={e => updateListItem('softwareCopyrights', item.id, { name: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded" placeholder="软件名称" />
                      <input type="text" value={item.type || ''} onChange={e => updateListItem('softwareCopyrights', item.id, { type: e.target.value })} className="p-2 text-sm border border-zinc-300 rounded col-span-full" placeholder="软件类型" />
                    </div>
                    <textarea value={item.description || ''} onChange={e => updateListItem('softwareCopyrights', item.id, { description: e.target.value })} className="w-full p-2 text-sm border border-zinc-300 rounded h-20" placeholder="软件概述..." />
                  </div>
                ))}
                <button onClick={() => addListItem('softwareCopyrights', { id: Math.random().toString(36).substr(2, 9) })} className="w-full py-2 border-2 border-dashed border-zinc-200 rounded-lg text-zinc-500 hover:text-indigo-600 hover:border-indigo-300 transition-all flex items-center justify-center gap-2">
                  <Plus size={18} /> 添加软件著作权
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
      <section>
        <SectionHeader id="skills" title="十一、技能描述" icon={Code} />
        <AnimatePresence>
          {activeSection === 'skills' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="p-4 bg-white border border-t-0 border-zinc-200 rounded-b-lg space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">技术栈</label>
                  <textarea value={data.skills.techStack || ''} onChange={e => updateSkills({ techStack: e.target.value })} className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none h-20" placeholder="熟练掌握 React, Node.js, Python 等..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">外语能力</label>
                  <input type="text" value={data.skills.foreignLanguage || ''} onChange={e => updateSkills({ foreignLanguage: e.target.value })} className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="英语六级 (CET-6), 日语 N2 等..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">技能证书</label>
                  <input type="text" value={data.skills.certificates || ''} onChange={e => updateSkills({ certificates: e.target.value })} className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="计算机二级, 教师资格证等..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-1">自我描述</label>
                  <textarea value={data.skills.selfDescription || ''} onChange={e => updateSkills({ selfDescription: e.target.value })} className="w-full p-2 border border-zinc-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none h-24" placeholder="简短的自我评价..." />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
