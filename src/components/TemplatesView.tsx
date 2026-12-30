import {Pencil, Plus, Send, Trash2} from 'lucide-react';
import {useState} from 'react';
import type {Translations} from '../i18n';
import type {MessageTemplate} from '../types';

interface TemplatesViewProps {
  t: Translations;
  templates: MessageTemplate[];
  onSaveTemplate: (template: MessageTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onUseTemplate: (template: MessageTemplate) => void;
}

export function TemplatesView({
  t,
  templates,
  onSaveTemplate,
  onDeleteTemplate,
  onUseTemplate,
}: TemplatesViewProps) {
  const [editing, setEditing] = useState<MessageTemplate | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MessageTemplate['category']>('utility');
  const [body, setBody] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);

  function openNew() {
    setEditing(null);
    setTitle('');
    setCategory('utility');
    setBody('');
    setIsFormOpen(true);
  }

  function openEdit(tpl: MessageTemplate) {
    setEditing(tpl);
    setTitle(tpl.title);
    setCategory(tpl.category);
    setBody(tpl.body);
    setIsFormOpen(true);
  }

  function handleSave() {
    if (!title.trim() || !body.trim()) return;
    onSaveTemplate({
      id: editing?.id || `tpl-${Date.now()}`,
      title: title.trim(),
      category,
      body,
      updatedAt: new Date().toISOString(),
    });
    setIsFormOpen(false);
    setEditing(null);
  }

  function categoryLabel(cat: MessageTemplate['category']) {
    if (cat === 'utility') return t.templates.catUtility;
    if (cat === 'business') return t.templates.catBusiness;
    return t.templates.catGeneral;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t.templates.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.templates.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0B7A5C] hover:bg-[#09634B] rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t.templates.createNew}
        </button>
      </div>

      {isFormOpen && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.templates.templateName}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.templates.category}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MessageTemplate['category'])}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#0B7A5C]"
              >
                <option value="utility">{t.templates.catUtility}</option>
                <option value="business">{t.templates.catBusiness}</option>
                <option value="general">{t.templates.catGeneral}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.templates.messageBody}
            </label>
            <textarea
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0B7A5C]"
              placeholder="प्रिय ग्राहक *{{Consumer Name}}*, आपली थकबाकी *₹{{ARREARS}}* आहे..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['{{Consumer Name}}', '{{CONSUMER NUMBER}}', '{{ARREARS}}', '{{Name of Section Office}}', '{{Due Date}}'].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${v}`)}
                className="px-2 py-1 text-xs font-mono bg-emerald-50 text-[#0B7A5C] border border-emerald-200 rounded cursor-pointer"
              >
                {v}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              {t.actions.cancel}
            </button>
            <button
              type="button"
              disabled={!title.trim() || !body.trim()}
              onClick={handleSave}
              className="px-4 py-2 text-xs font-medium text-white bg-[#0B7A5C] hover:bg-[#09634B] disabled:opacity-40 rounded-lg cursor-pointer"
            >
              {t.actions.save}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">{categoryLabel(tpl.category)}</p>
                <h3 className="text-sm font-semibold text-slate-900 mt-0.5">{tpl.title}</h3>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer"
                  aria-label={t.actions.edit}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTemplate(tpl.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                  aria-label={t.actions.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <pre className="text-xs text-slate-700 font-sans whitespace-pre-wrap bg-slate-50 border border-slate-100 rounded-lg p-3 leading-relaxed max-h-44 overflow-y-auto flex-1">
              {tpl.body}
            </pre>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => onUseTemplate(tpl)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B7A5C] hover:bg-[#09634B] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {t.actions.useTemplate}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
