import mammoth from 'mammoth';
import { ResumeData } from '../types';

const SECTION_TITLES: Record<string, string[]> = {
  education: ['教育背景', '教育经历', '教育'],
  campusExperience: ['校园经历', '学生工作', '校内经历'],
  internships: ['工作/实习经历', '实习经历', '工作经历', '实习经验', '任职经历', '就业经历'],
  projects: ['项目经验', '项目经历', '项目'],
  papers: ['论文', '论文发表', '科研成果', '发表论文'],
  competitions: ['竞赛经历', '竞赛', '比赛经历'],
  awards: ['荣誉奖项', '获奖情况', '奖励荣誉', '奖项'],
  patents: ['专利', '专利成果'],
  softwareCopyrights: ['软件著作权', '软著'],
  skills: ['技能描述', '专业技能', '技能', '个人技能', '证书技能'],
};

const DATE_RANGE_RE = /((?:19|20)\d{2}(?:[./-]\d{1,2})?(?:[./-]\d{1,2})?)\s*(?:-|—|–|~|至)\s*((?:19|20)\d{2}(?:[./-]\d{1,2})?(?:[./-]\d{1,2})?|至今|现在|present)/i;
const PHONE_RE = /(?:\+?86[-\s]?)?(1[3-9]\d{9})/;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

const normalizeText = (text: string) =>
  text
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findSection = (text: string, key: keyof typeof SECTION_TITLES) => {
  const titles = SECTION_TITLES[key];
  const matches = titles
    .map(title => {
      const regex = new RegExp(`(^|\\n)\\s*${escapeRegExp(title)}\\s*(\\n|$)`, 'i');
      const result = regex.exec(text);
      return result ? { index: result.index, title } : null;
    })
    .filter((item): item is { index: number; title: string } => Boolean(item))
    .sort((a, b) => a.index - b.index);

  if (!matches.length) return '';

  const start = matches[0].index + matches[0].title.length;
  const nextStarts = Object.values(SECTION_TITLES)
    .flat()
    .map(title => {
      const regex = new RegExp(`(^|\\n)\\s*${escapeRegExp(title)}\\s*(\\n|$)`, 'ig');
      let found: RegExpExecArray | null = null;
      while ((found = regex.exec(text))) {
        if (found.index > matches[0].index) return found.index;
      }
      return -1;
    })
    .filter(index => index > matches[0].index)
    .sort((a, b) => a - b);

  const end = nextStarts[0] ?? text.length;
  return text.slice(start, end).trim();
};

const splitBlocks = (section: string) =>
  normalizeText(section)
    .split(/\n\s*\n/)
    .map(block => block.trim())
    .filter(Boolean);

const firstMatch = (text: string, regex: RegExp) => regex.exec(text)?.[1] || '';

const extractTimeRange = (text: string) => DATE_RANGE_RE.exec(text)?.[0] || '';

const inferName = (lines: string[]) =>
  lines.find(line => /^[\u4e00-\u9fa5A-Za-z·]{2,20}$/.test(line) && !/(简历|个人|求职)/.test(line)) || '';

const parseEducation = (section: string): ResumeData['education'] =>
  splitBlocks(section).map(block => {
    const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
    const schoolLine = lines.find(line => /(大学|学院|学校)/.test(line)) || lines[0] || '';
    return {
      id: crypto.randomUUID(),
      timeRange: extractTimeRange(block),
      school: firstMatch(schoolLine, /(.*?(?:大学|学院|学校))/) || schoolLine,
      department: lines.find(line => /(学院|系|书院)/.test(line) && line !== schoolLine) || '',
      major: firstMatch(block, /(?:专业|方向)[:：]?\s*([^\n]+)/) || lines.find(line => /(专业|方向)/.test(line)) || '',
      degree: firstMatch(block, /(博士|硕士|本科|大专|MBA|EMBA)/),
      gpaScore: firstMatch(block, /GPA[:：]?\s*([0-9.]+)/i),
      gpaTotal: firstMatch(block, /GPA[:：]?\s*[0-9.]+\s*\/\s*([0-9.]+)/i),
      rank: firstMatch(block, /(前\s*\d+%|第[一二三四五六七八九十\d]+名)/),
    };
  });

const parseExperienceBlocks = (section: string, kind: 'internships' | 'projects' | 'competitions') =>
  splitBlocks(section).map(block => {
    const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
    const timeRange = extractTimeRange(block);
    const title = lines.find(line => line !== timeRange) || '';
    const description = lines.slice(1).join('\n');

    if (kind === 'internships') {
      return {
        id: crypto.randomUUID(),
        timeRange,
        company: title,
        position: lines[1] || '',
        skills: firstMatch(block, /(?:技能|技术栈)[:：]?\s*([^\n]+)/),
        description,
      };
    }

    if (kind === 'projects') {
      return {
        id: crypto.randomUUID(),
        timeRange,
        name: title,
        role: firstMatch(block, /(?:角色|职责|担任)[:：]?\s*([^\n]+)/) || lines[1] || '',
        description,
      };
    }

    return {
      id: crypto.randomUUID(),
      timeRange,
      name: title,
      type: firstMatch(block, /(?:类型|级别)[:：]?\s*([^\n]+)/),
      result: firstMatch(block, /(?:成绩|奖项|结果)[:：]?\s*([^\n]+)/),
      description,
    };
  });

const parseSimpleTimedBlocks = (section: string, mode: 'awards' | 'patents' | 'softwareCopyrights' | 'papers') =>
  splitBlocks(section).map(block => {
    const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
    const title = lines[0] || '';
    const date = extractTimeRange(block) || firstMatch(block, /((?:19|20)\d{2}(?:[./-]\d{1,2})?(?:[./-]\d{1,2})?)/);
    const description = lines.slice(1).join('\n');

    if (mode === 'awards') {
      return {
        id: crypto.randomUUID(),
        time: date,
        name: title,
        type: firstMatch(block, /(?:类型|级别)[:：]?\s*([^\n]+)/),
        result: firstMatch(block, /(?:成绩|奖项|结果)[:：]?\s*([^\n]+)/),
        description,
      };
    }

    if (mode === 'patents') {
      return {
        id: crypto.randomUUID(),
        publishTime: date,
        name: title,
        type: firstMatch(block, /(?:类型|专利类型)[:：]?\s*([^\n]+)/),
        number: firstMatch(block, /(?:专利号|申请号|公开号)[:：]?\s*([^\n]+)/),
        description,
      };
    }

    if (mode === 'softwareCopyrights') {
      return {
        id: crypto.randomUUID(),
        time: date,
        name: title,
        type: firstMatch(block, /(?:类型|类别)[:：]?\s*([^\n]+)/),
        description,
      };
    }

    return {
      id: crypto.randomUUID(),
      publishTime: date,
      name: title,
      type: firstMatch(block, /(?:类型|刊物|期刊)[:：]?\s*([^\n]+)/),
      authorOrder: firstMatch(block, /(?:作者|作者顺序)[:：]?\s*([^\n]+)/),
      link: firstMatch(block, /(https?:\/\/[^\s]+)/),
      description,
    };
  });

const fallbackExperienceBlocks = (text: string) =>
  splitBlocks(text)
    .filter(block => DATE_RANGE_RE.test(block) || /实习|项目|负责|参与|开发|研究/.test(block))
    .slice(0, 6);

export const extractTextFromResumeFile = async (file: File) => {
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (file.type === 'application/pdf' || extension === 'pdf') {
    const buffer = await file.arrayBuffer();
    const response = await fetch('/api/parse/pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf',
      },
      body: buffer,
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.error?.message || 'PDF 解析失败。');
    }

    return normalizeText(payload?.text || '');
  }

  if (extension === 'docx') {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return normalizeText(result.value);
  }

  throw new Error('传统解析当前仅支持 PDF 和 DOCX 文件。');
};

export const traditionalParseResumeText = (text: string): Partial<ResumeData> => {
  const normalized = normalizeText(text);
  const lines = normalized.split('\n').map(line => line.trim()).filter(Boolean);

  const educationSection = findSection(normalized, 'education');
  const campusSection = findSection(normalized, 'campusExperience');
  const internshipSection = findSection(normalized, 'internships');
  const projectSection = findSection(normalized, 'projects');
  const paperSection = findSection(normalized, 'papers');
  const competitionSection = findSection(normalized, 'competitions');
  const awardSection = findSection(normalized, 'awards');
  const patentSection = findSection(normalized, 'patents');
  const softwareSection = findSection(normalized, 'softwareCopyrights');
  const skillsSection = findSection(normalized, 'skills');

  const parsed: Partial<ResumeData> = {
    candidateInfo: {
      name: inferName(lines.slice(0, 6)),
      phone: PHONE_RE.exec(normalized)?.[1] || '',
      email: EMAIL_RE.exec(normalized)?.[0] || '',
      graduationYear: firstMatch(normalized, /(?:毕业时间|毕业年份|毕业)[:：]?\s*((?:19|20)\d{2})/),
      highestDegree: firstMatch(normalized, /(博士|硕士|本科|大专|MBA|EMBA)/),
    },
    education: educationSection ? parseEducation(educationSection) : [],
    campusExperience: campusSection
      ? splitBlocks(campusSection).map(description => ({ id: crypto.randomUUID(), description }))
      : [],
    internships: internshipSection ? parseExperienceBlocks(internshipSection, 'internships') as ResumeData['internships'] : [],
    projects: projectSection ? parseExperienceBlocks(projectSection, 'projects') as ResumeData['projects'] : [],
    papers: paperSection ? parseSimpleTimedBlocks(paperSection, 'papers') as ResumeData['papers'] : [],
    competitions: competitionSection ? parseExperienceBlocks(competitionSection, 'competitions') as ResumeData['competitions'] : [],
    awards: awardSection ? parseSimpleTimedBlocks(awardSection, 'awards') as ResumeData['awards'] : [],
    patents: patentSection ? parseSimpleTimedBlocks(patentSection, 'patents') as ResumeData['patents'] : [],
    softwareCopyrights: softwareSection ? parseSimpleTimedBlocks(softwareSection, 'softwareCopyrights') as ResumeData['softwareCopyrights'] : [],
    skills: {
      techStack: firstMatch(skillsSection, /(?:技术栈|技能)[:：]?\s*([^\n]+)/),
      foreignLanguage: firstMatch(skillsSection, /(?:英语|语言|外语)[:：]?\s*([^\n]+)/),
      certificates: firstMatch(skillsSection, /(?:证书|资格证)[:：]?\s*([^\n]+)/),
      selfDescription: firstMatch(skillsSection, /(?:自我评价|个人评价)[:：]?\s*([^\n]+)/),
    },
  };

  const hasStructuredContent = Boolean(
    parsed.education?.length ||
    parsed.internships?.length ||
    parsed.projects?.length ||
    parsed.competitions?.length ||
    parsed.awards?.length ||
    parsed.papers?.length ||
    parsed.patents?.length ||
    parsed.softwareCopyrights?.length ||
    parsed.campusExperience?.length
  );

  if (!hasStructuredContent) {
    const fallbackBlocks = fallbackExperienceBlocks(normalized);
    parsed.campusExperience = fallbackBlocks.length
      ? fallbackBlocks.map(description => ({ id: crypto.randomUUID(), description }))
      : [{ id: crypto.randomUUID(), description: normalized.slice(0, 3000) }];
    parsed.skills = {
      ...parsed.skills,
      selfDescription: parsed.skills?.selfDescription || normalized.slice(0, 500),
    };
  }

  return parsed;
};
