import type { ReactNode } from "react";
import { resultTones, type ResultTone } from "./result-ui";

export type ResultStat = {
  label: string;
  value: string;
  sub?: string;
  tone: ResultTone;
  /** Phần phụ thêm dưới chỉ số (ví dụ chênh lệch với lượt trước). */
  footer?: ReactNode;
};

/** Hàng thẻ chỉ số màu pastel của trang kết quả. Đặt bên trong một thẻ (resultCard). */
export default function ResultStats({ stats }: { stats: ResultStat[] }) {
  return (
    <div className="flex flex-wrap gap-3 p-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className={"box-border min-w-[160px] flex-1 rounded-[16px] px-5 py-4 " + resultTones[stat.tone]}
        >
          <div className="[font-size:13px] font-semibold">{stat.label}</div>
          <div
            className={
              "font-bold [line-height:1.25] tabular-nums " +
              (stat.value.length > 12 ? "[font-size:18px] py-1" : "[font-size:28px]")
            }
          >
            {stat.value}
          </div>
          {stat.sub && <div className="[font-size:13px]">{stat.sub}</div>}
          {stat.footer}
        </div>
      ))}
    </div>
  );
}
