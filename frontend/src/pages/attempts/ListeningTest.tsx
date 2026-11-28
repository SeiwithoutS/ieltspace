import LrExamScreen from "../../components/attempts/lr/LrExamScreen";
import type { ScreenProps } from "../../components/attempts/types";
import { listeningSample } from "../../data/lr-sample-exams";

export default function ListeningTest(props: ScreenProps) {
  return <LrExamScreen {...props} skill="LISTENING" sample={listeningSample} />;
}
