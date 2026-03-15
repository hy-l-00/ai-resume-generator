import React from 'react';
import { ResumeData } from '../types';
import { Mail, Phone, MapPin, Award, BookOpen, Briefcase, GraduationCap, Code, Trophy, FileText, Lightbulb, Cpu, FolderGit2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { buildDateRange, buildSingleDate } from '../utils/date';

interface Props {
  data: ResumeData;
  isEnglish?: boolean;
  previewLayout?: 'continuous' | 'paged';
  compact?: boolean;
  appUrl?: string;
  translationStale?: boolean;
}

type SectionDescriptor = {
  key: string;
  title: string;
  icon: any;
  weight: number;
  content: React.ReactNode;
};

const estimateTextWeight = (text?: string) => {
  if (!text) return 0;
  return Math.max(6, Math.ceil(text.length / 90) * 4);
};

export default function ResumePreview({
  data,
  isEnglish = false,
  previewLayout = 'continuous',
  compact = false,
  appUrl,
  translationStale = false,
}: Props) {
  const { candidateInfo, education, campusExperience, internships, projects, papers, competitions, awards, patents, softwareCopyrights, skills, theme } = data;

  const labels = {
    education: isEnglish ? 'Education' : '教育背景',
    internship: isEnglish ? 'Work / Internship' : '工作/实习经历',
    project: isEnglish ? 'Project Experience' : '项目经验',
    campus: isEnglish ? 'Campus Experience' : '校园经历',
    paper: isEnglish ? 'Publications' : '论文发表',
    competition: isEnglish ? 'Competitions' : '竞赛经历',
    award: isEnglish ? 'Awards' : '获奖荣誉',
    patent: isEnglish ? 'Patents' : '专利成果',
    software: isEnglish ? 'Software Copyrights' : '软件著作权',
    skills: isEnglish ? 'Skills' : '技能描述',
    techStack: isEnglish ? 'Tech Stack' : '技术栈',
    language: isEnglish ? 'Languages' : '外语能力',
    certificates: isEnglish ? 'Certificates' : '技能证书',
    selfDesc: isEnglish ? 'Self Evaluation' : '自我评价',
    hobbies: isEnglish ? 'Hobbies' : '兴趣爱好',
    age: isEnglish ? 'Age' : '年龄',
    politicalStatus: isEnglish ? 'Political Status' : '政治面貌',
    salary: isEnglish ? 'Expected Salary' : '期望月薪',
    availableDate: isEnglish ? 'Available' : '预计到岗',
    currentLocation: isEnglish ? 'Current Location' : '现居地',
    intentPosition: isEnglish ? 'Target Position' : '意向岗位',
    intentLocation: isEnglish ? 'Target Location' : '意向地',
    graduation: isEnglish ? 'Graduated' : '毕业',
    tutor: isEnglish ? 'Tutor' : '导师',
    lab: isEnglish ? 'Lab' : '实验室',
    research: isEnglish ? 'Research' : '研究方向',
    rank: isEnglish ? 'Rank' : '排名',
    patentLabel: isEnglish ? 'Patent' : '专利',
  };

  const themeStyles = theme ? {
    '--primary': theme.primaryColor,
    '--secondary': theme.secondaryColor || theme.primaryColor,
    '--bg': theme.backgroundColor,
    '--text': theme.textColor,
    '--accent': theme.accentColor || theme.primaryColor,
    '--radius': theme.borderRadius || '8px',
    fontFamily: theme.fontFamily || 'inherit',
  } as React.CSSProperties : {};

  const Section = ({ title, icon: Icon, children }: { title: string; icon: any; children: React.ReactNode }) => {
    if (React.Children.count(children) === 0) return null;
    return (
      <div className={compact ? 'mb-4' : 'mb-6'}>
        <div className={`flex items-center gap-2 border-b pb-1.5 ${compact ? 'mb-2' : 'mb-3'}`} style={{ borderColor: 'var(--primary, #e5e7eb)', opacity: 0.8 }}>
          <Icon style={{ color: 'var(--primary, #4f46e5)' }} size={compact ? 18 : 20} />
          <h2 className={`${compact ? 'text-lg' : 'text-xl'} font-bold uppercase tracking-wider`} style={{ color: 'var(--text, #1f2937)' }}>
            {title}
          </h2>
        </div>
        <div className={compact ? 'space-y-3' : 'space-y-4'}>
          {children}
        </div>
      </div>
    );
  };

  const renderHeader = () => (
    <header className={`flex flex-col md:flex-row gap-6 items-start md:items-center relative ${compact ? 'mb-6' : 'mb-8'}`}>
      {candidateInfo.photo && (
        <div className={`${compact ? 'w-24 h-32' : 'w-32 h-40'} flex-shrink-0 overflow-hidden shadow-sm`} style={{ borderRadius: 'var(--radius, 8px)', border: '2px solid var(--primary, #f3f4f6)' }}>
          <img src={candidateInfo.photo} alt={candidateInfo.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
      )}
      <div className="flex-1">
        <h1 className={`${compact ? 'text-3xl' : 'text-4xl'} font-black mb-2`} style={{ color: 'var(--text, #111827)' }}>
          {candidateInfo.name || (isEnglish ? 'Name' : '姓名')}
        </h1>
        <div className={`flex flex-wrap gap-y-2 gap-x-5 ${compact ? 'text-xs' : 'text-sm'} opacity-80`}>
          {candidateInfo.gender && <span className="flex items-center gap-1">{candidateInfo.gender}</span>}
          {candidateInfo.age && <span className="flex items-center gap-1">{labels.age}: {candidateInfo.age}</span>}
          {candidateInfo.phone && <span className="flex items-center gap-1"><Phone size={compact ? 12 : 14} /> {candidateInfo.phone}</span>}
          {candidateInfo.email && <span className="flex items-center gap-1"><Mail size={compact ? 12 : 14} /> {candidateInfo.email}</span>}
          {candidateInfo.hometown && <span className="flex items-center gap-1"><MapPin size={compact ? 12 : 14} /> {candidateInfo.hometown}</span>}
          {candidateInfo.currentLocation && <span className="flex items-center gap-1"><MapPin size={compact ? 12 : 14} /> {labels.currentLocation}: {candidateInfo.currentLocation}</span>}
          {candidateInfo.politicalStatus && <span className="flex items-center gap-1">{labels.politicalStatus}: {candidateInfo.politicalStatus}</span>}
        </div>
        <div className={`mt-4 flex flex-wrap gap-2 ${compact ? 'text-[11px]' : 'text-xs'}`}>
          {candidateInfo.highestDegree && <span className="px-3 py-1 rounded-full font-semibold" style={{ backgroundColor: 'var(--primary, #eef2ff)', color: 'var(--accent, #4338ca)', opacity: 0.9 }}>{candidateInfo.highestDegree}</span>}
          {(candidateInfo.graduationDate || candidateInfo.graduationYear) && <span className="px-3 py-1 bg-zinc-100 text-zinc-700 rounded-full font-semibold">{buildSingleDate(candidateInfo.graduationDate, candidateInfo.graduationYear)} {labels.graduation}</span>}
          {candidateInfo.recentPatent && <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full font-semibold">{labels.patentLabel}: {candidateInfo.recentPatent}</span>}
          {candidateInfo.expectedSalary && <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full font-semibold">{labels.salary}: {candidateInfo.expectedSalary}</span>}
          {candidateInfo.availableDate && <span className="px-3 py-1 bg-sky-50 text-sky-700 rounded-full font-semibold">{labels.availableDate}: {candidateInfo.availableDate}</span>}
        </div>
        {(candidateInfo.intentPosition1 || candidateInfo.intentPosition2 || candidateInfo.intentLocation1 || candidateInfo.intentLocation2) && (
          <div className={`mt-4 flex flex-wrap gap-x-4 gap-y-1 ${compact ? 'text-[11px]' : 'text-xs'} opacity-60`}>
            {(candidateInfo.intentPosition1 || candidateInfo.intentPosition2) && (
              <div className="flex items-center gap-1">
                <span className="font-bold">{labels.intentPosition}:</span>
                <span>{[candidateInfo.intentPosition1, candidateInfo.intentPosition2].filter(Boolean).join('、')}</span>
              </div>
            )}
            {(candidateInfo.intentLocation1 || candidateInfo.intentLocation2) && (
              <div className="flex items-center gap-1">
                <span className="font-bold">{labels.intentLocation}:</span>
                <span>{[candidateInfo.intentLocation1, candidateInfo.intentLocation2].filter(Boolean).join('、')}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );

  const sections: SectionDescriptor[] = [
    {
      key: 'education',
      title: labels.education,
      icon: GraduationCap,
      weight: 12 + education.length * (compact ? 8 : 10),
      content: (
        <Section title={labels.education} icon={GraduationCap}>
          {education.map((edu) => (
            <div key={edu.id} className="flex flex-col md:flex-row md:justify-between gap-1">
              <div>
                <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{edu.school} · {edu.department}</h3>
                <p className={`${compact ? 'text-xs' : 'text-sm'} opacity-80`}>{edu.major} · {edu.degree} {edu.degreeType && `(${edu.degreeType})`}</p>
                <div className={`mt-1 flex flex-wrap gap-x-4 gap-y-1 ${compact ? 'text-[11px]' : 'text-xs'} opacity-60`}>
                  {edu.tutorName && <span>{labels.tutor}: {edu.tutorName}</span>}
                  {edu.labName && <span>{labels.lab}: {edu.labName}</span>}
                  {edu.researchDirection && <span>{labels.research}: {edu.researchDirection}</span>}
                  {edu.gpaScore && <span>GPA: {edu.gpaScore}/{edu.gpaTotal}</span>}
                  {edu.rank && <span>{labels.rank}: {edu.rank}</span>}
                </div>
              </div>
              <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildDateRange(edu.startDate, edu.endDate, edu.timeRange)}</span>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'internship',
      title: labels.internship,
      icon: Briefcase,
      weight: 12 + internships.reduce((sum, item) => sum + 8 + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.internship} icon={Briefcase}>
          {internships.map((item) => (
            <div key={item.id}>
              <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-2">
                <div>
                  <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{item.company}</h3>
                  <p className={`${compact ? 'text-xs' : 'text-sm'} font-medium`} style={{ color: 'var(--primary, #4f46e5)' }}>{item.position}</p>
                </div>
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildDateRange(item.startDate, item.endDate, item.timeRange)}</span>
              </div>
              {item.skills && <p className={`${compact ? 'text-[11px]' : 'text-xs'} opacity-60 mb-2`}>{labels.techStack}: {item.skills}</p>}
              <p className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{item.description}</p>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'projects',
      title: labels.project,
      icon: FolderGit2,
      weight: 12 + projects.reduce((sum, item) => sum + 8 + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.project} icon={FolderGit2}>
          {projects.map((item) => (
            <div key={item.id}>
              <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-2">
                <div>
                  <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{item.name}</h3>
                  <p className={`${compact ? 'text-xs' : 'text-sm'} font-medium`} style={{ color: 'var(--primary, #4f46e5)' }}>{item.role}</p>
                </div>
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildDateRange(item.startDate, item.endDate, item.timeRange)}</span>
              </div>
              <p className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{item.description}</p>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'campus',
      title: labels.campus,
      icon: BookOpen,
      weight: 10 + campusExperience.reduce((sum, item) => sum + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.campus} icon={BookOpen}>
          {campusExperience.map((exp) => (
            <p key={exp.id} className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{exp.description}</p>
          ))}
        </Section>
      ),
    },
    {
      key: 'papers',
      title: labels.paper,
      icon: FileText,
      weight: 10 + papers.reduce((sum, item) => sum + 8 + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.paper} icon={FileText}>
          {papers.map((item) => (
            <div key={item.id}>
              <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-1">
                <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{item.name}</h3>
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildSingleDate(item.exactDate, item.publishTime)}</span>
              </div>
              <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium mb-2`} style={{ color: 'var(--primary, #4f46e5)' }}>{item.type} · {item.authorOrder}</p>
              {item.link && <p className={`${compact ? 'text-[11px]' : 'text-xs'} opacity-40 mb-2 underline`}>{item.link}</p>}
              <p className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{item.description}</p>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'competitions',
      title: labels.competition,
      icon: Trophy,
      weight: 10 + competitions.reduce((sum, item) => sum + 8 + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.competition} icon={Trophy}>
          {competitions.map((item) => (
            <div key={item.id}>
              <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-1">
                <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{item.name}</h3>
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildDateRange(item.startDate, item.endDate, item.timeRange)}</span>
              </div>
              <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium mb-2`} style={{ color: 'var(--primary, #4f46e5)' }}>{item.type} · {item.result}</p>
              <p className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{item.description}</p>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'awards',
      title: labels.award,
      icon: Award,
      weight: 8 + awards.reduce((sum, item) => sum + 6 + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.award} icon={Award}>
          {awards.map((item) => (
            <div key={item.id}>
              <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-1">
                <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{item.name}</h3>
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildSingleDate(item.exactDate, item.time)}</span>
              </div>
              <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium mb-2`} style={{ color: 'var(--primary, #4f46e5)' }}>{item.type} · {item.result}</p>
              <p className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{item.description}</p>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'patents',
      title: labels.patent,
      icon: Lightbulb,
      weight: 8 + patents.reduce((sum, item) => sum + 6 + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.patent} icon={Lightbulb}>
          {patents.map((item) => (
            <div key={item.id}>
              <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-1">
                <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{item.name}</h3>
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildSingleDate(item.exactDate, item.publishTime)}</span>
              </div>
              <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium mb-1`} style={{ color: 'var(--primary, #4f46e5)' }}>{item.type} · {item.number}</p>
              <p className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{item.description}</p>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'software',
      title: labels.software,
      icon: Cpu,
      weight: 8 + softwareCopyrights.reduce((sum, item) => sum + 6 + estimateTextWeight(item.description), 0),
      content: (
        <Section title={labels.software} icon={Cpu}>
          {softwareCopyrights.map((item) => (
            <div key={item.id}>
              <div className="flex flex-col md:flex-row md:justify-between gap-1 mb-1">
                <h3 className="font-bold" style={{ color: 'var(--text, #1f2937)' }}>{item.name}</h3>
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-medium opacity-60`}>{buildSingleDate(item.exactDate, item.time)}</span>
              </div>
              <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium mb-1`} style={{ color: 'var(--primary, #4f46e5)' }}>{item.type}</p>
              <p className={`${compact ? 'text-xs leading-6' : 'text-sm leading-relaxed'} whitespace-pre-wrap opacity-90`}>{item.description}</p>
            </div>
          ))}
        </Section>
      ),
    },
    {
      key: 'skills',
      title: labels.skills,
      icon: Code,
      weight: 14 + estimateTextWeight(skills.techStack) + estimateTextWeight(skills.foreignLanguage) + estimateTextWeight(skills.certificates),
      content: (
        <Section title={labels.skills} icon={Code}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {skills.techStack && (
              <div>
                <h4 className="text-xs font-bold opacity-40 uppercase mb-2">{labels.techStack}</h4>
                <p className={`${compact ? 'text-xs' : 'text-sm'} opacity-90`}>{skills.techStack}</p>
              </div>
            )}
            {skills.foreignLanguage && (
              <div>
                <h4 className="text-xs font-bold opacity-40 uppercase mb-2">{labels.language}</h4>
                <p className={`${compact ? 'text-xs' : 'text-sm'} opacity-90`}>{skills.foreignLanguage}</p>
              </div>
            )}
            {skills.certificates && (
              <div className="col-span-full">
                <h4 className="text-xs font-bold opacity-40 uppercase mb-2">{labels.certificates}</h4>
                <p className={`${compact ? 'text-xs' : 'text-sm'} opacity-90`}>{skills.certificates}</p>
              </div>
            )}
          </div>
        </Section>
      ),
    },
    ...(skills.selfDescription ? [{
      key: 'selfDesc',
      title: labels.selfDesc,
      icon: Lightbulb,
      weight: 8 + estimateTextWeight(skills.selfDescription),
      content: (
        <Section title={labels.selfDesc} icon={Lightbulb}>
          <p className={`${compact ? 'text-xs' : 'text-sm'} italic leading-relaxed opacity-80`}>"{skills.selfDescription}"</p>
        </Section>
      ),
    }] : []),
    ...(candidateInfo.hobbies ? [{
      key: 'hobbies',
      title: labels.hobbies,
      icon: BookOpen,
      weight: 6 + estimateTextWeight(candidateInfo.hobbies),
      content: (
        <div className={`mt-10 pt-6 border-t ${compact ? 'mb-2' : ''}`} style={{ borderColor: 'var(--primary, #f3f4f6)', opacity: 0.5 }}>
          <h4 className="text-xs font-bold opacity-40 uppercase mb-2">{labels.hobbies}</h4>
          <p className={`${compact ? 'text-xs' : 'text-sm'} opacity-80`}>{candidateInfo.hobbies}</p>
        </div>
      ),
    }] : []),
  ];

  const visibleSections = sections.filter(section => Boolean(section.content));

  const translationWarning = isEnglish && translationStale ? (
    <div className="no-print rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 shadow-sm">
      <p className="text-sm font-semibold">英文预览已过期，需重新翻译</p>
      <p className="mt-1 text-xs text-amber-700">你刚修改了中文内容，当前英文简历仍是旧版本。请点击顶部“更新英文简历”。</p>
    </div>
  ) : null;

  const renderContinuous = () => (
    <div className="space-y-4">
      {translationWarning}
      {appUrl && (
        <div className="no-print rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-zinc-900">电子简历入口</p>
              <p className="mt-1 text-xs text-zinc-500">后续可直接用于手机访问和扫码查看长图版简历。</p>
              <p className="mt-2 break-all text-xs text-zinc-600">{appUrl}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-zinc-200 bg-white p-2">
                <QRCodeSVG value={appUrl} size={88} level="M" includeMargin />
              </div>
              <div className="text-xs text-zinc-500 md:max-w-[140px]">
                手机扫码后可直接查看电子版简历，后面可以继续扩展成专门的移动端展示页。
              </div>
            </div>
          </div>
        </div>
      )}
      <div className={`resume-container ${compact ? 'resume-compact' : ''} p-4 md:p-8 shadow-xl bg-white rounded-xl`} style={themeStyles}>
      <div style={{ color: 'var(--text, #1f2937)', backgroundColor: 'var(--bg, #ffffff)' }}>
        {renderHeader()}
        {visibleSections.map(section => (
          <React.Fragment key={section.key}>{section.content}</React.Fragment>
        ))}
      </div>
      </div>
    </div>
  );

  const pageCapacity = compact ? 130 : 105;
  const pages: SectionDescriptor[][] = [];
  let currentPage: SectionDescriptor[] = [];
  let currentWeight = compact ? 26 : 30;

  visibleSections.forEach(section => {
    if (currentPage.length && currentWeight + section.weight > pageCapacity) {
      pages.push(currentPage);
      currentPage = [section];
      currentWeight = section.weight;
      return;
    }
    currentPage.push(section);
    currentWeight += section.weight;
  });
  if (currentPage.length) {
    pages.push(currentPage);
  }

  const renderPaged = () => (
    <div className="resume-paged-stack">
      {translationWarning}
      {pages.map((pageSections, pageIndex) => (
        <div key={`page-${pageIndex}`} className={`resume-page ${compact ? 'resume-page-compact' : ''}`}>
          <div className={`resume-container ${compact ? 'resume-compact' : ''}`} style={themeStyles}>
            <div style={{ color: 'var(--text, #1f2937)', backgroundColor: 'var(--bg, #ffffff)' }}>
              {pageIndex === 0 ? renderHeader() : (
                <div className={`${compact ? 'mb-4' : 'mb-6'} flex items-center justify-between border-b pb-2`} style={{ borderColor: 'var(--primary, #e5e7eb)', opacity: 0.75 }}>
                  <span className={`${compact ? 'text-xs' : 'text-sm'} font-semibold`} style={{ color: 'var(--accent, #4338ca)' }}>
                    {candidateInfo.name || (isEnglish ? 'Resume' : '简历')}
                  </span>
                  <span className={`${compact ? 'text-[11px]' : 'text-xs'} opacity-60`}>
                    {pageIndex + 1} / {pages.length}
                  </span>
                </div>
              )}
              {pageSections.map(section => (
                <React.Fragment key={section.key}>{section.content}</React.Fragment>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="resume-print-root">
      {previewLayout === 'paged' ? renderPaged() : renderContinuous()}
    </div>
  );
}
