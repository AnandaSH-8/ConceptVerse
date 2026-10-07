import { NetworkingLessonPage } from "@/components/chapters/networking-lesson-page";
import { getNetworkingLesson } from "@/data/networking-lessons";

export default function DnsPage() {
  return <NetworkingLessonPage lesson={getNetworkingLesson("dns")} />;
}
