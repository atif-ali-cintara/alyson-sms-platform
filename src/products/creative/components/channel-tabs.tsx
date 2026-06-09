import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MessageSquare, Mail, Search } from "lucide-react";
import type { ReactNode } from "react";
import type { Channel } from "@/products/creative/lib/multichannel";

interface Props {
  defaultValue?: Channel;
  sms: ReactNode;
  email: ReactNode;
  gads: ReactNode;
  className?: string;
}

export function ChannelTabs({ defaultValue = "SMS", sms, email, gads, className }: Props) {
  return (
    <Tabs defaultValue={defaultValue} className={className}>
      <TabsList>
        <TabsTrigger value="SMS"><MessageSquare className="h-3.5 w-3.5 mr-1.5" />SMS</TabsTrigger>
        <TabsTrigger value="Email"><Mail className="h-3.5 w-3.5 mr-1.5" />Email</TabsTrigger>
        <TabsTrigger value="Google Ads"><Search className="h-3.5 w-3.5 mr-1.5" />Google Ads</TabsTrigger>
      </TabsList>
      <TabsContent value="SMS" className="mt-4">{sms}</TabsContent>
      <TabsContent value="Email" className="mt-4">{email}</TabsContent>
      <TabsContent value="Google Ads" className="mt-4">{gads}</TabsContent>
    </Tabs>
  );
}
