export interface ToolFieldOption {
  value: string;
  label: string;
}

export interface ToolField {
  key: string;
  label: string;
  type: "select" | "text" | "password";
  options?: ToolFieldOption[];
  defaultValue?: string;
  placeholder?: string;
  help?: string;
  required?: boolean;
  showIf?: (values: Record<string, string>) => boolean;
}

export interface ToolContentSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface ToolFaq {
  question: string;
  answer: string;
}

export interface ToolConfig {
  slug: string;
  name: string;
  shortName: string;
  cardDescription: string;
  endpoint: string;
  accept: string;
  acceptLabel: string;
  multiple: boolean;
  minFiles: number;
  icon:
    | "file-word"
    | "presentation"
    | "file-text"
    | "file-input"
    | "image"
    | "images"
    | "merge"
    | "split"
    | "compress"
    | "rotate"
    | "lock"
    | "scissors";
  h1: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  outputLabel: string;
  fields: ToolField[];
  confirmPassword?: boolean;
  steps: { title: string; text: string }[];
  sections: ToolContentSection[];
  faqs: ToolFaq[];
  related: string[];
  blogSlugs: string[];
}

export interface User {
  id: number;
  email: string;
  full_name: string | null;
  plan: string;
  is_verified: boolean;
  created_at: string;
}

export interface OutputFile {
  id: string;
  filename: string;
  size: number;
  content_type: string;
  label: string | null;
  download_url: string;
  expires_at: string;
}

export interface Job {
  id: string;
  tool: string;
  status: "queued" | "processing" | "completed" | "failed";
  progress: number;
  message: string | null;
  error: string | null;
  input_filename: string;
  input_size: number;
  input_count: number;
  output_size: number | null;
  engine: string | null;
  note: string | null;
  created_at: string;
  completed_at: string | null;
  expires_at: string;
  outputs: OutputFile[];
  download_url: string | null;
}

export interface JobList {
  items: Job[];
  total: number;
  page: number;
  page_size: number;
}

export interface Stats {
  total_conversions: number;
  conversions_this_month: number;
  successful: number;
  failed: number;
  by_tool: Record<string, number>;
  storage_bytes: number;
  recent: Job[];
}

export interface Plan {
  code: string;
  name: string;
  description: string | null;
  price_cents: number;
  currency: string;
  interval: string;
  features: string[];
  max_upload_mb: number;
  daily_limit: number;
}

export interface HealthInfo {
  status: string;
  version: string;
  features: {
    libreoffice: boolean;
    tesseract_ocr: boolean;
    stripe: boolean;
    smtp: boolean;
  };
  limits: {
    max_upload_mb: number;
    premium_max_upload_mb: number;
    max_pdf_pages: number;
    file_ttl_minutes: number;
  };
}

export interface BlogSection {
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  publishedAt: string;
  readMinutes: number;
  toolSlug: string;
  sections: BlogSection[];
}
