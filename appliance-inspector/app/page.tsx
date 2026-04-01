import InspectionForm from "@/app/components/InspectionForm";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-100">
      {/* Top bar */}
      <header className="bg-slate-800 text-white px-4 pt-safe-top sticky top-0 z-10 shadow-md">
        <div className="max-w-lg mx-auto flex items-center gap-3 py-4">
          <div className="w-8 h-8 bg-emerald-400 rounded-lg flex items-center justify-center text-slate-800 font-black text-sm">
            AI
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">Appliance Inspector</h1>
            <p className="text-slate-400 text-xs">Powered by Claude Vision</p>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 pt-5">
        <InspectionForm />
      </div>
    </main>
  );
}
