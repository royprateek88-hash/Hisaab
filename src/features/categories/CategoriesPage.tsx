import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Eye, EyeOff, Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { Button } from '../../components/Button';
import { AVAILABLE_CATEGORY_ICONS, CategoryIcon } from '../../components/CategoryIcon';
import { RoundIconButton } from '../../components/RoundIconButton';
import { Sheet } from '../../components/Sheet';
import { useAllCategories } from '../../db/hooks';
import { createCategory, swapCategoryOrder, updateCategory } from '../../db/repositories';
import type { CategoryRecord } from '../../db/schema';
import { CATEGORY_COLORS } from '../../db/seed';

export function CategoriesPage() {
  const { t } = useTranslation();
  const { showSnackbar } = useAppFeedback();
  const categories = useAllCategories();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRecord | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>('tag');
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [nameError, setNameError] = useState(false);

  function getLabel(cat: CategoryRecord): string {
    return cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '');
  }

  function openNew() {
    setEditing(null);
    setName('');
    setIcon('tag');
    setColor(CATEGORY_COLORS[0]);
    setNameError(false);
    setSheetOpen(true);
  }

  function openEdit(cat: CategoryRecord) {
    setEditing(cat);
    setName(getLabel(cat));
    setIcon(cat.icon);
    setColor(cat.color);
    setNameError(false);
    setSheetOpen(true);
  }

  async function handleSave() {
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    if (editing) {
      await updateCategory(editing.id, { customName: name, icon, color });
    } else {
      await createCategory({ customName: name, icon, color });
    }
    setSheetOpen(false);
    showSnackbar({ message: t('categoryManager.saved') });
  }

  async function handleMove(index: number, delta: -1 | 1) {
    const target = categories[index + delta];
    const current = categories[index];
    if (!current || !target) return;
    await swapCategoryOrder(current.id, target.id);
  }

  return (
    <div className="animate-page-enter space-y-5">
      <header className="flex items-center gap-3">
        <Link
          to="/more"
          className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-pill bg-surface px-4 text-label font-medium text-ink"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{t('actions.back')}</span>
        </Link>
        <h1 className="text-title font-semibold text-ink">{t('categoryManager.title')}</h1>
      </header>

      <Button variant="lime" onClick={openNew}>
        {t('categoryManager.addCategory')}
      </Button>

      <ul className="space-y-2.5">
        {categories.map((cat, index) => {
          const label = getLabel(cat);
          return (
            <li
              key={cat.id}
              className={`rounded-tile bg-surface p-4 ${cat.hidden ? 'opacity-65' : ''}`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-on-accent"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  >
                    <CategoryIcon name={cat.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-body font-medium leading-snug text-ink">{label}</div>
                    {cat.hidden && (
                      <span className="text-caption font-medium text-muted">
                        {t('categoryManager.hiddenBadge')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  <RoundIconButton
                    tone="surface"
                    icon={<ArrowUp className="h-4 w-4" />}
                    label={t('categoryManager.moveUp')}
                    disabled={index === 0}
                    onClick={() => void handleMove(index, -1)}
                    className="w-full disabled:opacity-35"
                  />
                  <RoundIconButton
                    tone="surface"
                    icon={<ArrowDown className="h-4 w-4" />}
                    label={t('categoryManager.moveDown')}
                    disabled={index === categories.length - 1}
                    onClick={() => void handleMove(index, 1)}
                    className="w-full disabled:opacity-35"
                  />
                  <RoundIconButton
                    tone="surface"
                    icon={<Pencil className="h-4 w-4" />}
                    label={t('actions.edit')}
                    onClick={() => openEdit(cat)}
                    className="w-full"
                  />
                  <RoundIconButton
                    tone="surface"
                    icon={cat.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    label={cat.hidden ? t('categoryManager.show') : t('categoryManager.hide')}
                    onClick={() => void updateCategory(cat.id, { hidden: !cat.hidden })}
                    className="w-full"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <Sheet
        open={sheetOpen}
        title={editing ? t('categoryManager.editCategory') : t('categoryManager.addCategory')}
        onClose={() => setSheetOpen(false)}
      >
        <div className="space-y-5">
          <div className="space-y-1">
            <label htmlFor="cat-name" className="block text-caption font-medium text-muted">
              {t('categoryManager.nameLabel')}
            </label>
            <input
              id="cat-name"
              type="text"
              value={name}
              onChange={(event) => {
                setNameError(false);
                setName(event.target.value);
              }}
              placeholder={t('categoryManager.namePlaceholder')}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
            />
            {nameError && (
              <p className="text-caption font-medium text-danger" role="alert">
                {t('categoryManager.nameRequired')}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <span className="block text-caption font-medium text-muted">
              {t('categoryManager.iconLabel')}
            </span>
            <div className="grid grid-cols-5 gap-2">
              {AVAILABLE_CATEGORY_ICONS.map((iconKey) => {
                const selected = icon === iconKey;
                return (
                  <button
                    key={iconKey}
                    type="button"
                    aria-pressed={selected}
                    aria-label={iconKey}
                    onClick={() => setIcon(iconKey)}
                    className={`pressable flex min-h-[48px] items-center justify-center rounded-tile border-2 ${
                      selected ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-surface text-ink'
                    }`}
                  >
                    <CategoryIcon name={iconKey} className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-caption font-medium text-muted">
              {t('categoryManager.colorLabel')}
            </span>
            <div className="grid grid-cols-5 gap-2">
              {CATEGORY_COLORS.map((hex) => {
                const selected = color === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-pressed={selected}
                    aria-label={hex}
                    onClick={() => setColor(hex)}
                    className={`pressable flex min-h-[48px] items-center justify-center rounded-pill border-4 ${
                      selected ? 'border-ink' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          </div>

          <Button variant="lime" onClick={() => void handleSave()}>
            {t('actions.save')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
