import { NetworkingLessonPage } from "@/components/chapters/networking-lesson-page";
import { getNetworkingLesson } from "@/data/networking-lessons";

export default function UdpPage() {
  return <NetworkingLessonPage lesson={getNetworkingLesson("udp")} />;
}
