// Шаблон пересоздаётся при каждом переходе — даёт мягкое появление новой страницы.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
