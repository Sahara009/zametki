// template пересоздаётся при каждой навигации → мягкий «перелист» страницы
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
