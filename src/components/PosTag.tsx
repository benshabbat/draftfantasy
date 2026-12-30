import { POS_NAME } from "@/lib/format";
import type { Pos } from "@/lib/types";

/** התפקיד של שחקן, בצבע קבוע לכל עמדה */
export const PosTag = ({ type }: { type: Pos }) => <span className="pos" data-pos={type}>{POS_NAME[type]}</span>;
