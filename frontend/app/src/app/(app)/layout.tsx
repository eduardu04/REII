import { Concha } from "@/components/concha";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return <Concha>{children}</Concha>;
}
