// Large page title with a short intro, shared by the Experience and Blogs pages.
interface PageHeaderProps {
  title: string;
  children: React.ReactNode;
}

export default function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="pb-8 pt-10 sm:pb-12 sm:pt-16">
      <h1 className="fluid text-[length:clamp(3rem,11vw,8rem)] font-extrabold leading-none tracking-tight">
        {title}
      </h1>
      <p className="fluid mt-4 max-w-2xl text-pretty text-[length:clamp(1rem,1.4vw,1.25rem)] leading-relaxed text-muted-foreground">
        {children}
      </p>
    </header>
  );
}
