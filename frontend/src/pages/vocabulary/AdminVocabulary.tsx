import StaffLayout from "../../components/layout/StaffLayout";
import { SetDirectory } from "./SetDirectory";
import { SetEditor } from "./SetEditor";
import { useState } from "react";
import type { VocabularySet } from "../../data/vocabulary";
import type { Crumb } from "../../lib/shared/breadcrumbs";
import { canNavigate } from "../../lib/shared/navigation-guard";
import "./vocabulary.css";
import "./admin-vocabulary.css";

export default function AdminVocabulary() {
  const [selected, setSelected] = useState<VocabularySet | null>(null);
  // Breadcrumb phản ánh trang đang xem; từ màn soạn bấm "Quản lý từ vựng" để về danh sách (qua navigation guard).
  const crumbs: Crumb[] = [
    { label: "Quản lý", page: "AdminHome" },
    selected
      ? { label: "Quản lý từ vựng", page: "AdminVocabulary", onSelect: () => { if (canNavigate()) setSelected(null); } }
      : { label: "Quản lý từ vựng" },
    ...(selected ? [{ label: selected.title }] : []),
  ];
  return (
    <StaffLayout active="vocabulary" crumbs={crumbs} contentClassName="vocab-admin p-4 sm:p-6 md:p-8">
        <div className="vocabulary vocab-admin-content">
          {selected
            ? <SetEditor key={selected.id} set={selected} onSetUpdate={setSelected} />
            : <SetDirectory onOpen={setSelected} />}
        </div>
    </StaffLayout>
  );
}
