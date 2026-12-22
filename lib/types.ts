export type EventStatus = "open" | "closed";

export type ClubEvent = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // "19:00 – 21:00"
  location: string;
  description: string;
  flyerId: string; // id dokumen media, gambar ukuran penuh
  ogId: string; // id dokumen media, versi kecil buat preview WhatsApp
  flyerW: number;
  flyerH: number;
  quota: number; // 0 = tanpa batas
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
};

export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverId: string;
  ogId: string;
  published: boolean;
  publishedAt: string;
  updatedAt: string;
};

export type Participant = {
  uid: string;
  name: string;
  photoURL: string;
  joinedAt: Date | null;
};
