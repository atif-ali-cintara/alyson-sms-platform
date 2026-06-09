export type NotificationType = "recommendation" | "compliance" | "campaign" | "report" | "phone" | "system";

export type AppNotification = {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
};

export type NotificationsResponse = {
  notifications: AppNotification[];
  unread: number;
};
