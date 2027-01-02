import fs from "fs";
import path from "path";
import { projects as defaultProjects, type Project } from "@/app/(pages)/portfolio/data";
import {
  allTemplates as defaultTemplates,
  type TemplateData,
} from "@/app/shared/data/templates-data";
import { blogPosts as defaultBlogPosts, type BlogPost } from "@/app/shared/data/blog-posts";

const DATA_DIR = path.join(process.cwd(), "data");
const PORTFOLIO_FILE = path.join(DATA_DIR, "portfolio.json");
const TEMPLATES_FILE = path.join(DATA_DIR, "templates.json");
const INQUIRIES_FILE = path.join(DATA_DIR, "inquiries.json");
const ANALYTICS_FILE = path.join(DATA_DIR, "analytics.json");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");
const BLOGS_FILE = path.join(DATA_DIR, "blogs.json");
const CHATS_FILE = path.join(DATA_DIR, "chats.json");

export interface InquiryRecord {
  id: string;
  name?: string;
  email?: string;
  whatsapp?: string;
  phone?: string;
  project?: string;
  budget?: string;
  message?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: Date | string;
  [key: string]: unknown;
}

export interface AnalyticsDailyStats {
  visitors?: number;
  pageviews?: number;
  visitorIds?: string[];
}

export interface AnalyticsRecentVisit {
  path?: string;
  device?: string;
  referrer?: string;
  timestamp?: string;
  [key: string]: unknown;
}

export interface AnalyticsData {
  daily?: Record<string, AnalyticsDailyStats>;
  pages?: Record<string, number>;
  recent?: AnalyticsRecentVisit[];
}

export interface SiteSettings {
  studioName: string;
  tagline: string;
  studioEmail: string;
  studioWhatsapp: string;
  studioPhone: string;
  studioLocation: string;
  calendlyUrl: string;
  currency: string;
  announcementEnabled: boolean;
  announcementBadge: string;
  announcementText: string;
  announcementLink: string;
  heroBadge: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroPrimaryBtnText: string;
  heroPrimaryBtnUrl: string;
  heroSecondaryBtnText: string;
  heroSecondaryBtnUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  facebookUrl: string;
  twitterUrl: string;
  responseTime: string;
  startingBudget: string;
  notificationEmail: string;
  gmailSender: string;
  gmailAppPassword: string;
  emailNotificationsEnabled: boolean;
  resendApiKey?: string;
  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  sender: "client" | "developer" | "system";
  senderName?: string;
  text: string;
  attachmentName?: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  clientName: string;
  clientContact?: string;
  developerId: string;
  developerName: string;
  developerRole: string;
  developerAvatar: string;
  status: "active" | "resolved";
  unreadForAdmin: number;
  unreadForClient: number;
  developerTypingUntil?: number;
  clientTypingUntil?: number;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T, writeDefault = false): T {
  try {
    ensureDir();
    if (!fs.existsSync(filePath)) {
      if (writeDefault) {
        fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf-8");
      }
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, value: unknown, label: string): void {
  try {
    ensureDir();
    fs.writeFileSync(filePath, JSON.stringify(value, null, 2), "utf-8");
  } catch (err) {
    console.error(`Local ${label} save error:`, err);
  }
}

// --------------------------------------------------------------------------
// 1. PORTFOLIO
// --------------------------------------------------------------------------
export async function getPortfolioItems(): Promise<Project[]> {
  return readJsonFile<Project[]>(PORTFOLIO_FILE, defaultProjects, true);
}

export async function addPortfolioItem(project: Project): Promise<void> {
  const list = await getPortfolioItems();
  const next = list.filter((p) => p.name.toLowerCase() !== project.name.toLowerCase());
  next.unshift(project);
  writeJsonFile(PORTFOLIO_FILE, next, "portfolio");
}

export async function deletePortfolioItem(name: string): Promise<void> {
  const list = await getPortfolioItems();
  const filtered = list.filter((p) => p.name.toLowerCase() !== name.toLowerCase());
  writeJsonFile(PORTFOLIO_FILE, filtered, "portfolio");
}

// --------------------------------------------------------------------------
// 2. LEGACY TEMPLATE DATA
// --------------------------------------------------------------------------
export async function getTemplateItems(): Promise<TemplateData[]> {
  return readJsonFile<TemplateData[]>(TEMPLATES_FILE, defaultTemplates, true);
}

export async function addTemplateItem(template: TemplateData): Promise<void> {
  const list = await getTemplateItems();
  const next = list.filter((t) => t.id !== template.id && t.slug !== template.slug);
  next.unshift(template);
  writeJsonFile(TEMPLATES_FILE, next, "template");
}

export async function deleteTemplateItem(idOrSlug: string): Promise<void> {
  const list = await getTemplateItems();
  const filtered = list.filter((t) => t.id !== idOrSlug && t.slug !== idOrSlug);
  writeJsonFile(TEMPLATES_FILE, filtered, "template");
}

// --------------------------------------------------------------------------
// 3. INQUIRIES
// --------------------------------------------------------------------------
export async function getInquiriesList(): Promise<InquiryRecord[]> {
  return readJsonFile<InquiryRecord[]>(INQUIRIES_FILE, []);
}

export async function addInquiry(inquiry: InquiryRecord): Promise<void> {
  const list = await getInquiriesList();
  list.unshift(inquiry);
  writeJsonFile(INQUIRIES_FILE, list, "inquiry");
}

export async function updateInquiryStatus(id: string, status: string): Promise<void> {
  const list = await getInquiriesList();
  const updated = list.map((inq) => (inq.id === id ? { ...inq, status } : inq));
  writeJsonFile(INQUIRIES_FILE, updated, "inquiry");
}

export async function deleteInquiryItem(id: string): Promise<void> {
  const list = await getInquiriesList();
  const filtered = list.filter((i) => i.id !== id);
  writeJsonFile(INQUIRIES_FILE, filtered, "inquiry");
}

// --------------------------------------------------------------------------
// 4. ANALYTICS
// --------------------------------------------------------------------------
export async function getAnalyticsData(): Promise<AnalyticsData> {
  return readJsonFile<AnalyticsData>(ANALYTICS_FILE, {
    daily: {},
    pages: {},
    recent: [],
  });
}

export async function saveAnalyticsData(data: AnalyticsData): Promise<void> {
  writeJsonFile(ANALYTICS_FILE, data, "analytics");
}

// --------------------------------------------------------------------------
// 5. SITE SETTINGS & CONTROL
// --------------------------------------------------------------------------
export async function getSiteSettings(): Promise<SiteSettings> {
  const defaultSettings: SiteSettings = {
    studioName: "Looksbay Studio",
    tagline: "Premier Squarespace Circle Platinum Design & Engineering Studio",
    studioEmail: "hello@looksbay.com",
    studioWhatsapp: "+1 (415) 555-2671",
    studioPhone: "+1 (415) 555-2671",
    studioLocation: "New York, USA & Remote Worldwide",
    calendlyUrl: "https://calendly.com/looksbay",
    currency: "USD ($)",
    announcementEnabled: true,
    announcementBadge: "",
    announcementText: "Now accepting bespoke website commissions for 2026.",
    announcementLink: "",
    heroBadge: "Squarespace Circle Platinum Agency",
    heroHeadline: "We craft luxury Squarespace websites that command attention & drive conversions.",
    heroSubtitle:
      "Bespoke 7.1 websites, fluid engine architecture, custom CSS/JS engineering, 90+ PageSpeed technical SEO, and conversion-ready templates for ambitious brands.",
    heroPrimaryBtnText: "Start a Project",
    heroPrimaryBtnUrl: "/contact",
    heroSecondaryBtnText: "Explore Templates",
    heroSecondaryBtnUrl: "/templates",
    instagramUrl: "https://www.instagram.com/looksbay",
    linkedinUrl: "https://www.linkedin.com/company/looksbay",
    facebookUrl: "https://www.facebook.com/looksbay",
    twitterUrl: "https://twitter.com/looksbay",
    responseTime: "Within 4 business hours",
    startingBudget: "$2,500+",
    notificationEmail: "helplooksbay@gmail.com",
    gmailSender: "helplooksbay@gmail.com",
    gmailAppPassword: "",
    emailNotificationsEnabled: true,
  };

  return readJsonFile<SiteSettings>(SETTINGS_FILE, defaultSettings, true);
}

export async function saveSiteSettings(data: Partial<SiteSettings>): Promise<void> {
  writeJsonFile(SETTINGS_FILE, data, "settings");
}

// --------------------------------------------------------------------------
// 6. BLOG CMS
// --------------------------------------------------------------------------
export async function getBlogPosts(): Promise<BlogPost[]> {
  const data = readJsonFile<BlogPost[]>(BLOGS_FILE, defaultBlogPosts, true);
  return data.length > 0 ? data : defaultBlogPosts;
}

export async function addBlogPost(post: BlogPost): Promise<void> {
  const list = await getBlogPosts();
  const next = list.filter((p) => p.slug !== post.slug);
  next.unshift(post);
  writeJsonFile(BLOGS_FILE, next, "blog");
}

export async function deleteBlogPost(slug: string): Promise<void> {
  const list = await getBlogPosts();
  const updated = list.filter((p) => p.slug !== slug);
  writeJsonFile(BLOGS_FILE, updated, "blog");
}

// --------------------------------------------------------------------------
// 7. LIVE DEVELOPER CHAT
// --------------------------------------------------------------------------
export async function getChatSessions(): Promise<ChatSession[]> {
  const data = readJsonFile<ChatSession[]>(CHATS_FILE, [], true);
  return Array.isArray(data) ? data : [];
}

export async function getChatSession(id: string): Promise<ChatSession | null> {
  const sessions = await getChatSessions();
  return sessions.find((s) => s.id === id) || null;
}

export async function saveChatSession(session: ChatSession): Promise<void> {
  const list = await getChatSessions();
  const existingIdx = list.findIndex((s) => s.id === session.id);
  if (existingIdx >= 0) {
    list[existingIdx] = session;
  } else {
    list.unshift(session);
  }
  list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  writeJsonFile(CHATS_FILE, list, "chat");
}

export async function addChatMessage(
  sessionId: string,
  msg: {
    sender: "client" | "developer" | "system";
    senderName?: string;
    text: string;
    attachmentName?: string;
  },
  sessionMeta?: {
    clientName?: string;
    clientContact?: string;
    developerId?: string;
    developerName?: string;
    developerRole?: string;
    developerAvatar?: string;
  }
): Promise<ChatSession> {
  let session = await getChatSession(sessionId);
  const now = new Date().toISOString();

  const newMsg: ChatMessage = {
    id: `m_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    sender: msg.sender,
    senderName: msg.senderName,
    text: msg.text,
    attachmentName: msg.attachmentName,
    timestamp: now,
  };

  if (!session) {
    session = {
      id: sessionId,
      clientName: sessionMeta?.clientName || "Prospective Client",
      clientContact: sessionMeta?.clientContact || "",
      developerId: sessionMeta?.developerId || "mahidi",
      developerName: sessionMeta?.developerName || "Mahidi Shikder",
      developerRole: sessionMeta?.developerRole || "Lead Squarespace Architect",
      developerAvatar: sessionMeta?.developerAvatar || "/assets/favicon.png",
      status: "active",
      unreadForAdmin: msg.sender === "client" ? 1 : 0,
      unreadForClient: msg.sender === "developer" ? 1 : 0,
      createdAt: now,
      updatedAt: now,
      messages: [newMsg],
    };
  } else {
    if (sessionMeta?.clientName && session.clientName === "Prospective Client") {
      session.clientName = sessionMeta.clientName;
    }
    if (sessionMeta?.clientContact) {
      session.clientContact = sessionMeta.clientContact;
    }
    session.messages.push(newMsg);
    session.updatedAt = now;
    if (msg.sender === "client") {
      session.unreadForAdmin = (session.unreadForAdmin || 0) + 1;
      session.status = "active";
    } else if (msg.sender === "developer") {
      session.unreadForClient = (session.unreadForClient || 0) + 1;
    }
  }

  await saveChatSession(session);
  return session;
}

export async function setTypingIndicator(
  sessionId: string,
  who: "developer" | "client",
  isTyping: boolean
): Promise<void> {
  const session = await getChatSession(sessionId);
  if (!session) return;
  const expiry = isTyping ? Date.now() + 4500 : 0;
  if (who === "developer") {
    session.developerTypingUntil = expiry;
  } else {
    session.clientTypingUntil = expiry;
  }
  await saveChatSession(session);
}

export async function markChatRead(sessionId: string, reader: "admin" | "client"): Promise<void> {
  const session = await getChatSession(sessionId);
  if (!session) return;
  if (reader === "admin") {
    session.unreadForAdmin = 0;
  } else {
    session.unreadForClient = 0;
  }
  await saveChatSession(session);
}

export async function resolveChatSession(
  sessionId: string,
  resolved: boolean = true
): Promise<void> {
  const session = await getChatSession(sessionId);
  if (!session) return;
  session.status = resolved ? "resolved" : "active";
  session.updatedAt = new Date().toISOString();
  await saveChatSession(session);
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  const list = await getChatSessions();
  const filtered = list.filter((s) => s.id !== sessionId);
  writeJsonFile(CHATS_FILE, filtered, "chat");
}
