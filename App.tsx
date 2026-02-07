
import React, { useState, useRef, ChangeEvent, useEffect } from 'react';
import { Project, Sprite, Block, BlockCategory, Asset, ProjectTemplate } from './types';
import { BLOCK_TEMPLATES, CATEGORY_COLORS, CATEGORY_LABELS, MOCK_TEMPLATES, MOCK_ASSETS } from './constants';
import { HyperEngine } from './services/engine';
import { generateSpriteImage, suggestScripts } from './services/gemini';
import { 
  Play, Square, Plus, Trash2, 
  Layers, Settings, Sparkles, Move, 
  Zap, Save, ChevronRight, X, LayoutGrid, 
  ShoppingBag, Search, Download, ArrowLeft, Upload, Camera, Database,
  Cpu, Wand2, Check, FileCode, Rocket, FolderOpen
} from 'lucide-react';

const uid = () => Math.random().toString(36).substr(2, 9);

const LOGO_SVG_URL = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiMzYjgyZjYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cG9seWdvbiBwb2ludHM9IjEzIDIgMyAxNCAxMiAxNCAxMSAyMiAyMSAxMCAxMiAxMCAxMyAyIi8+PC9zdmc+";

const INITIAL_PROJECT: Project = {
  id: 'new-project',
  name: 'Новый Проект',
  variables: {},
  sprites: [
    {
      id: 'sprite-logo',
      name: 'HyperLogo',
      x: 0,
      y: 0,
      rotation: 0,
      scale: 1,
      opacity: 1,
      visible: true,
      image: LOGO_SVG_URL,
      scripts: []
    }
  ]
};

type ViewMode = 'menu' | 'editor' | 'templates' | 'store' | 'ai-scripts';

const FloatingBackground = () => {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 opacity-20">
      {[...Array(15)].map((_, i) => (
        <div 
          key={i}
          className={`absolute rounded-2xl ${Object.values(CATEGORY_COLORS)[i % 7]} blur-xl animate-pulse`}
          style={{
            width: Math.random() * 100 + 50 + 'px',
            height: Math.random() * 40 + 20 + 'px',
            top: Math.random() * 100 + '%',
            left: Math.random() * 100 + '%',
            transform: `rotate(${Math.random() * 360}deg)`,
            animationDuration: (Math.random() * 10 + 5) + 's',
            animationDelay: (Math.random() * 5) + 's'
          }}
        />
      ))}
    </div>
  );
};

const App: React.FC = () => {
  const [view, setView] = useState<ViewMode>('menu');
  const [project, setProject] = useState<Project>(INITIAL_PROJECT);
  const [activeSpriteId, setActiveSpriteId] = useState<string>(INITIAL_PROJECT.sprites[0].id);
  const [isRunning, setIsRunning] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGoal, setAiGoal] = useState('');
  const [suggestedBlocks, setSuggestedBlocks] = useState<any[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [cameraSetting, setCameraSetting] = useState('средний план');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAiModal, setShowAiModal] = useState(false);

  const engineRef = useRef<HyperEngine | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const activeSprite = project.sprites.find(s => s.id === activeSpriteId) || project.sprites[0];

  const handleRun = () => {
    setIsRunning(true);
    engineRef.current = new HyperEngine(project, (updated) => setProject(updated));
    engineRef.current.run();
  };

  const handleStop = () => {
    setIsRunning(false);
    if (engineRef.current) engineRef.current.stop();
  };

  const handleExportHtml = () => {
    const projectData = JSON.stringify(project);
    const htmlTemplate = `
<!DOCTYPE html>
<html>
<head>
    <title>${project.name} - HyperCode Export</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>body { background: #0f172a; overflow: hidden; }</style>
</head>
<body>
    <div id="game-container" class="w-screen h-screen flex items-center justify-center"></div>
    <script>
        const project = ${projectData};
        // Минимальный рантайм для экспорта будет внедрен здесь
        console.log("Запуск проекта:", project.name);
        alert("Проект экспортирован! В реальной версии здесь будет полноценный движок HyperEngine.");
    </script>
</body>
</html>`;
    const blob = new Blob([htmlTemplate], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name}.html`;
    a.click();
  };

  const importTemplate = (template: ProjectTemplate) => {
    setProject({ ...template, id: uid() });
    if (template.sprites.length > 0) setActiveSpriteId(template.sprites[0].id);
    setView('editor');
  };

  const importAsset = (asset: Asset) => {
    const newSprite: Sprite = {
      id: uid(),
      name: asset.name,
      x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, visible: true,
      image: asset.url,
      scripts: []
    };
    setProject(prev => ({ ...prev, sprites: [...prev.sprites, newSprite] }));
    setActiveSpriteId(newSprite.id);
    setView('editor');
  };

  const updateBlockParam = (blockId: string, paramKey: string, value: any) => {
    setProject(prev => {
      const newSprites = prev.sprites.map(sprite => {
        if (sprite.id === activeSpriteId) {
          const updatedScripts = JSON.parse(JSON.stringify(sprite.scripts));
          const findAndModify = (block: Block): boolean => {
            if (block.id === blockId) {
              block.params = { ...block.params, [paramKey]: value };
              return true;
            }
            if (block.next) return findAndModify(block.next);
            return false;
          };
          for (const b of updatedScripts) {
            if (findAndModify(b)) break;
          }
          return { ...sprite, scripts: updatedScripts };
        }
        return sprite;
      });
      return { ...prev, sprites: newSprites };
    });
  };

  // Added addBlockToScript to fix the reported error
  const addBlockToScript = (template: Partial<Block>) => {
    const newBlock: Block = {
      id: uid(),
      type: template.type || '',
      category: (template.category as BlockCategory) || 'motion',
      label: template.label || '',
      params: template.params ? JSON.parse(JSON.stringify(template.params)) : {},
    };

    setProject(prev => {
      const newSprites = prev.sprites.map(sprite => {
        if (sprite.id === activeSpriteId) {
          return { ...sprite, scripts: [...sprite.scripts, newBlock] };
        }
        return sprite;
      });
      return { ...prev, sprites: newSprites };
    });
  };

  const handleAiSuggest = async () => {
    if (!aiGoal) return;
    setIsSuggesting(true);
    const suggestions = await suggestScripts(aiGoal);
    setSuggestedBlocks(suggestions);
    setIsSuggesting(false);
  };

  const applyAiScript = () => {
    if (suggestedBlocks.length === 0) return;
    
    let rootBlock: Block | null = null;
    let currentBlock: Block | null = null;

    suggestedBlocks.forEach((item) => {
      let template: any = null;
      for (const cat in BLOCK_TEMPLATES) {
        const found = BLOCK_TEMPLATES[cat as BlockCategory]?.find(b => b.type === item.type);
        if (found) { template = found; break; }
      }

      if (template) {
        const newBlock: Block = {
          id: uid(),
          type: template.type,
          category: template.category,
          label: template.label,
          params: { ...template.params, ...item.params }
        };

        if (!rootBlock) rootBlock = newBlock;
        else if (currentBlock) currentBlock.next = newBlock;
        currentBlock = newBlock;
      }
    });

    if (rootBlock) {
      if (rootBlock.type !== 'WHEN_STARTED') {
        const startBlock: Block = {
          id: uid(), type: 'WHEN_STARTED', label: 'При запуске', category: 'event', params: {}, next: rootBlock
        };
        rootBlock = startBlock;
      }
      setProject(prev => {
        const newSprites = prev.sprites.map(s => {
          if (s.id === activeSpriteId) return { ...s, scripts: [...s.scripts, rootBlock as Block] };
          return s;
        });
        return { ...prev, sprites: newSprites };
      });
      setView('editor');
    }
  };

  const renderScriptChain = (block: Block): React.ReactNode => {
    const parts = block.label.split(/\[(.*?)\]/);
    const isEntry = block.type === 'WHEN_STARTED' || block.type === 'WHEN_TAPPED';
    
    return (
      <div className="flex flex-col items-center" key={block.id}>
        <div className={`
          ${CATEGORY_COLORS[block.category]} 
          ${isEntry ? 'rounded-t-[2.5rem] rounded-b-2xl' : 'rounded-2xl'}
          px-6 py-4 text-white font-bold min-w-[280px] shadow-2xl border-t border-white/20 border-b-4 border-black/30 
          flex flex-wrap items-center gap-2 group transition-all hover:scale-[1.03] hover:brightness-110 relative
        `}>
          {isEntry && <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-white/20 rounded-full" />}
          {parts.map((part, i) => {
            if (i % 2 === 1) {
              const paramKey = part;
              return (
                <input
                  key={`${block.id}-${paramKey}`}
                  type="text"
                  value={block.params[paramKey] ?? ''}
                  onChange={(e) => updateBlockParam(block.id, paramKey, e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-lg px-3 py-1 text-xs w-20 text-center focus:ring-2 focus:ring-white/50 outline-none placeholder-white/30"
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }
            return <span key={i} className="drop-shadow-md">{part}</span>;
          })}
        </div>
        {block.next && (
          <>
            <div className="w-5 h-4 bg-black/20 flex items-center justify-center">
               <div className="w-1.5 h-full bg-white/10" />
            </div>
            {renderScriptChain(block.next)}
          </>
        )}
      </div>
    );
  };

  if (view === 'menu') return (
    <div className="flex h-screen w-screen items-center justify-center bg-slate-950 relative overflow-hidden">
      <FloatingBackground />
      <div className="z-10 text-center max-w-4xl w-full px-6 flex flex-col items-center">
        <div className="mb-8 p-6 bg-blue-500/10 rounded-[3rem] border border-blue-500/20 backdrop-blur-xl animate-bounce-slow">
           <Zap className="w-24 h-24 text-blue-500 fill-blue-500 drop-shadow-[0_0_30px_rgba(59,130,246,0.5)]" />
        </div>
        <h1 className="text-7xl font-black mb-4 tracking-tighter bg-gradient-to-b from-white to-slate-500 bg-clip-text text-transparent">
          HYPERCODE PRO
        </h1>
        <p className="text-slate-400 text-xl mb-12 max-w-lg mx-auto">
          Твой ИИ-усиленный движок для создания игр и приложений будущего.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
          <button 
            onClick={() => { setProject(INITIAL_PROJECT); setView('editor'); }}
            className="group flex flex-col items-start p-6 bg-blue-600 hover:bg-blue-500 rounded-3xl transition-all shadow-2xl shadow-blue-600/20"
          >
            <Plus className="mb-4 group-hover:rotate-90 transition-transform" />
            <span className="text-2xl font-bold">Новый проект</span>
            <span className="text-blue-200/60 text-sm">Создай шедевр с нуля</span>
          </button>
          
          <button 
            onClick={() => setView('templates')}
            className="group flex flex-col items-start p-6 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-3xl transition-all"
          >
            <Rocket className="mb-4 text-purple-500" />
            <span className="text-2xl font-bold">Шаблоны</span>
            <span className="text-slate-500 text-sm">Быстрый старт из примеров</span>
          </button>

          <button 
            onClick={() => setView('store')}
            className="group flex flex-col items-start p-6 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-3xl transition-all"
          >
            <ShoppingBag className="mb-4 text-pink-500" />
            <span className="text-2xl font-bold">Маркетплейс</span>
            <span className="text-slate-500 text-sm">Скачивай спрайты и звуки</span>
          </button>

          <button 
            className="group flex flex-col items-start p-6 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-3xl transition-all opacity-50 cursor-not-allowed"
          >
            <FolderOpen className="mb-4 text-amber-500" />
            <span className="text-2xl font-bold">Мои проекты</span>
            <span className="text-slate-500 text-sm">Локальное хранилище (скоро)</span>
          </button>
        </div>
        
        <div className="mt-16 text-slate-600 flex items-center gap-4 text-sm font-medium">
          <span className="hover:text-slate-400 cursor-pointer transition-colors">v2.5 Enterprise</span>
          <span className="w-1 h-1 bg-slate-800 rounded-full" />
          <span className="hover:text-slate-400 cursor-pointer transition-colors">By World Class Senior Team</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-200 relative">
      <FloatingBackground />
      <input type="file" ref={fileInputRef} onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const result = event.target?.result as string;
            if (result) {
              const newSprite: Sprite = {
                id: uid(),
                name: file.name.split('.')[0],
                x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, visible: true,
                image: result,
                scripts: []
              };
              setProject(prev => ({ ...prev, sprites: [...prev.sprites, newSprite] }));
              setActiveSpriteId(newSprite.id);
            }
          };
          reader.readAsDataURL(file);
        }
      }} className="hidden" accept="image/*" />
      
      {/* Sidebar */}
      <aside className="w-72 border-r border-slate-800/50 flex flex-col bg-slate-900/40 backdrop-blur-3xl z-10">
        <div className="p-6 flex justify-between items-center bg-slate-950/40">
          <button onClick={() => setView('menu')} className="text-xl font-black bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent flex items-center gap-2 hover:scale-105 transition-transform">
            <Zap className="fill-blue-500 text-blue-500" size={24} /> HyperCode
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="space-y-1 mb-6">
            <button onClick={() => setView('templates')} className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 transition-colors text-slate-400 hover:text-white">
              <LayoutGrid size={20} className="text-blue-400" /> Шаблоны
            </button>
            <button onClick={() => setView('store')} className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 transition-colors text-slate-400 hover:text-white">
              <ShoppingBag size={20} className="text-pink-400" /> Магазин ресурсов
            </button>
            <button onClick={() => setView('ai-scripts')} className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${view === 'ai-scripts' ? 'bg-indigo-600 text-white' : 'hover:bg-white/5 text-slate-400 hover:text-white'}`}>
              <Cpu size={20} className={view === 'ai-scripts' ? 'text-white' : 'text-indigo-400'} /> ИИ Скрипты
            </button>
          </div>

          <div className="flex items-center justify-between px-2">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Спрайты</span>
            <div className="flex gap-2">
              <button onClick={() => setProject(p => ({ ...p, sprites: [...p.sprites, { id: uid(), name: 'Спрайт', x:0, y:0, rotation:0, scale:1, opacity:1, visible:true, image: 'https://picsum.photos/200/200', scripts:[] }] }))} 
                className="p-1.5 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/20 transition-colors"><Plus size={16} /></button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            {project.sprites.map(sprite => (
              <div key={sprite.id} onClick={() => { setActiveSpriteId(sprite.id); if(view==='ai-scripts') setView('editor'); }}
                className={`group relative p-1.5 rounded-2xl border-2 transition-all cursor-pointer overflow-hidden ${activeSpriteId === sprite.id ? 'border-blue-500 bg-blue-500/20 scale-[1.02]' : 'border-slate-800 bg-slate-900/60'}`}>
                <div className="aspect-square bg-slate-800 rounded-xl overflow-hidden mb-1">
                  <img src={sprite.image} className="w-full h-full object-cover" />
                </div>
                <p className="text-[10px] font-bold truncate text-center px-1 pb-1">{sprite.name}</p>
                <button onClick={(e) => { e.stopPropagation(); setProject(p => ({...p, sprites: p.sprites.filter(s => s.id !== sprite.id)})); }} 
                  className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all scale-75"><Trash2 size={12} /></button>
              </div>
            ))}
            <button onClick={() => setShowAiModal(true)} className="aspect-square flex flex-col items-center justify-center p-2 rounded-2xl border-2 border-dashed border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 transition-all group">
              <Sparkles size={24} className="group-hover:rotate-12 transition-transform" />
              <span className="text-[9px] font-black uppercase mt-2">ИИ Спрайт</span>
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-950/40 border-t border-slate-800/50 space-y-2">
           <button onClick={handleExportHtml} className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 py-2.5 rounded-xl font-bold transition-all text-sm border border-white/5">
             <FileCode size={16} /> Экспорт в HTML
           </button>
           <button onClick={() => alert('Сохранено')} className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 py-2.5 rounded-xl font-bold transition-all text-sm shadow-lg shadow-blue-600/20">
             <Save size={16} /> Сохранить проект
           </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col relative z-10 bg-slate-950/60">
        {view === 'ai-scripts' ? (
          /* AI SCRIPTS VIEW */
          <div className="flex-1 flex flex-col p-12 overflow-y-auto">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2 className="text-4xl font-black mb-2 flex items-center gap-4">
                  <Cpu className="text-indigo-500 w-10 h-10" /> ИИ Программист
                </h2>
                <p className="text-slate-500">Генерация логики для спрайта <span className="text-indigo-400 font-bold">{activeSprite.name}</span></p>
              </div>
              <button onClick={() => setView('editor')} className="px-6 py-3 bg-slate-900 border border-slate-800 rounded-2xl hover:border-slate-700 transition-all flex items-center gap-2 font-bold">
                <ArrowLeft size={18} /> Вернуться в редактор
              </button>
            </div>
            
            <div className="max-w-4xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-slate-900/50 border border-slate-800 rounded-[2.5rem] p-10 backdrop-blur-2xl flex flex-col">
                <label className="text-xs font-black text-slate-500 uppercase tracking-widest mb-4">Твое техзадание</label>
                <textarea 
                  value={aiGoal}
                  onChange={(e) => setAiGoal(e.target.value)}
                  placeholder="Опиши что должен делать спрайт. Например: Пусть он гоняется за курсором и увеличивается в размере при нажатии."
                  className="w-full flex-1 bg-slate-950 border border-slate-800 rounded-3xl p-6 text-white text-lg focus:ring-4 focus:ring-indigo-500/20 outline-none h-64 resize-none mb-6 placeholder-slate-700"
                />
                <button 
                  onClick={handleAiSuggest}
                  disabled={isSuggesting || !aiGoal}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 py-5 rounded-[2rem] font-black text-xl flex items-center justify-center gap-3 transition-all shadow-2xl shadow-indigo-600/30 active:scale-95 disabled:opacity-50"
                >
                  {isSuggesting ? <div className="w-7 h-7 border-4 border-white/20 border-t-white rounded-full animate-spin" /> : <><Wand2 size={24} /> Магия кода</>}
                </button>
              </div>

              <div className="space-y-6">
                {suggestedBlocks.length > 0 ? (
                  <div className="animate-in fade-in slide-in-from-right duration-500">
                    <div className="bg-slate-900/40 border border-slate-800 rounded-[2.5rem] p-8 backdrop-blur-xl">
                      <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-black">Предпросмотр логики</h3>
                        <button onClick={applyAiScript} className="p-3 bg-emerald-600 hover:bg-emerald-500 rounded-full text-white transition-all scale-110 active:scale-90">
                          <Check size={24} />
                        </button>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        {suggestedBlocks.map((b, i) => (
                          <React.Fragment key={i}>
                            <div className="bg-slate-800/80 px-6 py-3 rounded-2xl border border-white/5 w-full text-center">
                               <p className="text-xs text-indigo-400 font-black uppercase mb-1">{b.type}</p>
                               <div className="flex flex-wrap justify-center gap-2">
                                 {Object.entries(b.params).map(([k, v]) => (
                                   <span key={k} className="text-[10px] bg-black/40 px-2 py-0.5 rounded text-slate-400">{k}: {v as any}</span>
                                 ))}
                               </div>
                            </div>
                            {i < suggestedBlocks.length - 1 && <div className="w-1 h-4 bg-white/5" />}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full border-4 border-dashed border-slate-900 rounded-[2.5rem] flex flex-col items-center justify-center text-slate-700 p-12 text-center">
                    <Cpu size={64} className="mb-6 opacity-10" />
                    <p className="text-lg font-bold">Опиши цель слева, чтобы ИИ сгенерировал алгоритм.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* STANDARD EDITOR VIEW */
          <>
            <header className="h-20 border-b border-white/5 flex items-center justify-between px-8 bg-slate-950/40 backdrop-blur-md z-10">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
                  <Move className="text-blue-500" size={20} />
                </div>
                <h2 className="text-2xl font-black">
                  <span className="text-slate-500 font-medium">Спрайт:</span> {activeSprite.name}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                {!isRunning ? (
                  <button onClick={handleRun} className="flex items-center gap-3 bg-emerald-600 hover:bg-emerald-500 px-8 py-3 rounded-[1.5rem] font-black shadow-2xl shadow-emerald-600/30 transition-all active:scale-95 group">
                    <Play size={20} className="fill-current group-hover:scale-125 transition-transform" /> ЗАПУСК
                  </button>
                ) : (
                  <button onClick={handleStop} className="flex items-center gap-3 bg-red-600 hover:bg-red-500 px-8 py-3 rounded-[1.5rem] font-black shadow-2xl shadow-red-600/30 transition-all active:scale-95">
                    <Square size={20} className="fill-current" /> СТОП
                  </button>
                )}
              </div>
            </header>

            <div className="flex-1 flex overflow-hidden">
              {/* Blocks Palette */}
              <div className="w-80 border-r border-white/5 bg-slate-900/20 overflow-y-auto p-6 space-y-8 no-scrollbar">
                {Object.entries(BLOCK_TEMPLATES).map(([category, blocks]) => (
                  <div key={category} className="space-y-4">
                    <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-[0.3em] pl-2">{CATEGORY_LABELS[category as BlockCategory]}</h3>
                    <div className="space-y-2.5">
                      {blocks.map((b, i) => (
                        <div key={i} onClick={() => addBlockToScript(b)} 
                          className={`${CATEGORY_COLORS[category as BlockCategory]} hover:scale-[1.02] active:scale-95 p-4 rounded-2xl text-white font-bold text-sm shadow-xl cursor-pointer transition-all flex items-center justify-between border-b-4 border-black/20 group`}>
                          <span className="truncate pr-2">{b.label.replace(/\[.*?\]/g, '...')}</span>
                          <Plus size={16} className="opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Scripts Area */}
              <div className="flex-1 bg-transparent block-grid overflow-auto p-12 flex flex-col items-center">
                {activeSprite.scripts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-800 text-center select-none animate-in fade-in duration-1000">
                    <div className="w-32 h-32 bg-slate-900 rounded-[3rem] flex items-center justify-center mb-8 border border-white/5 shadow-inner">
                      <FileCode size={48} className="opacity-20" />
                    </div>
                    <p className="text-2xl font-black mb-2 opacity-50 uppercase tracking-tighter">Пустой холст</p>
                    <p className="max-w-xs text-slate-700 font-medium italic">Добавь блоки из меню слева или используй ИИ Скрипты для генерации магии.</p>
                  </div>
                ) : (
                  <div className="space-y-1 w-full max-w-2xl py-20">
                    {activeSprite.scripts.map(s => renderScriptChain(s))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Runtime Preview Overlay */}
      {isRunning && (
        <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-center overflow-hidden animate-in zoom-in duration-300">
          <div className="relative w-full h-full max-w-[1280px] max-h-[720px] bg-slate-900 rounded-[3rem] border-[12px] border-slate-800 shadow-[0_0_100px_rgba(0,0,0,0.8)] flex items-center justify-center overflow-hidden">
             {/* Runtime Grid Background */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#475569 1px, transparent 1px), linear-gradient(90deg, #475569 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
            
            <div className="absolute top-8 left-8 flex flex-col gap-3 z-10 pointer-events-none">
              {Object.entries(project.variables).map(([name, val]) => (
                <div key={name} className="bg-amber-500/10 backdrop-blur-xl px-5 py-3 rounded-2xl border border-amber-500/20 flex items-center gap-4 shadow-2xl">
                  <Database size={16} className="text-amber-500" />
                  <span className="font-black text-xs uppercase tracking-widest text-amber-500/50">{name}</span>
                  <span className="text-2xl font-black text-white">{val}</span>
                </div>
              ))}
            </div>

            {project.sprites.map(s => (
              <div key={s.id} className="absolute transition-all duration-200 ease-linear"
                style={{ transform: `translate(${s.x}px, ${s.y}px) rotate(${s.rotation}deg) scale(${s.scale})`, opacity: s.visible ? s.opacity : 0 }}>
                <img src={s.image} className="w-32 h-32 object-contain drop-shadow-2xl" />
              </div>
            ))}
            
            <button onClick={handleStop} className="absolute top-8 right-8 bg-white/10 hover:bg-red-500 hover:text-white p-4 rounded-[2rem] text-slate-400 backdrop-blur-3xl transition-all active:scale-90 border border-white/10">
              <X size={32} />
            </button>
          </div>
        </div>
      )}

      {/* AI Sprite Generation Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/80 backdrop-blur-2xl p-6 animate-in fade-in duration-300">
          <div className="bg-slate-900 border border-indigo-500/20 rounded-[3rem] p-12 max-w-xl w-full shadow-[0_0_100px_rgba(79,70,229,0.2)]">
            <h3 className="text-3xl font-black mb-4 flex items-center gap-4"><Sparkles className="text-indigo-400 w-10 h-10" /> ИИ Кузница Спрайтов</h3>
            <p className="text-slate-400 mb-8 font-medium">Опиши что нужно создать. Gemini сгенерирует уникальный арт для твоего проекта.</p>
            
            <textarea value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="Пример: Пират-осьминог в стиле киберпанк, векторная графика..."
              className="w-full bg-slate-950 border border-slate-800 rounded-3xl p-6 text-white text-lg focus:ring-4 focus:ring-indigo-500/20 outline-none h-40 mb-6 resize-none" />
            
            <div className="mb-8 space-y-3">
               <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 px-2">
                 <Camera size={14} /> Ракурс камеры
               </label>
               <select value={cameraSetting} onChange={(e) => setCameraSetting(e.target.value)}
                 className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-6 py-4 text-slate-200 focus:ring-4 focus:ring-indigo-500/20 outline-none appearance-none cursor-pointer">
                 <option value="крупный план">Крупный план (детали)</option>
                 <option value="средний план">Средний план (персонаж)</option>
                 <option value="полный рост">Полный рост</option>
                 <option value="широкий угол">Пейзаж / широкая сцена</option>
                 <option value="вид сверху">Изометрия / Вид сверху</option>
               </select>
            </div>

            <div className="flex gap-4">
              <button onClick={() => setShowAiModal(false)} className="flex-1 py-4 bg-slate-800 rounded-2xl font-black text-slate-400 hover:bg-slate-700 transition-colors">Отмена</button>
              <button onClick={async () => {
                setIsGenerating(true);
                const fullPrompt = `${aiPrompt}, ракурс: ${cameraSetting}`;
                const img = await generateSpriteImage(fullPrompt);
                if (img) {
                  const newSprite = {id: uid(), name: aiPrompt.slice(0,10) || 'ИИ Спрайт', x:0, y:0, rotation:0, scale:1, opacity:1, visible:true, image: img, scripts:[]};
                  setProject(prev => ({...prev, sprites: [...prev.sprites, newSprite]}));
                  setActiveSpriteId(newSprite.id);
                  setShowAiModal(false);
                }
                setIsGenerating(false);
              }} disabled={isGenerating || !aiPrompt} className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 rounded-3xl font-black text-white flex items-center justify-center gap-3 transition-all shadow-xl shadow-indigo-600/30">
                {isGenerating ? <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin" /> : 'Создать Спрайт'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
