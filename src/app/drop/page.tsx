import { redirect } from "next/navigation";

// Дроп теперь — секция на главной. Старые ссылки /drop ведут туда.
export default function DropPage() {
  redirect("/#drop");
}
