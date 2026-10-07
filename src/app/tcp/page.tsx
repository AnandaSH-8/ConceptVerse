import { NetworkingLessonPage } from "@/components/chapters/networking-lesson-page";
import { getNetworkingLesson } from "@/data/networking-lessons";

export default function TcpPage() {
  return <NetworkingLessonPage lesson={getNetworkingLesson("tcp")} />;
}
