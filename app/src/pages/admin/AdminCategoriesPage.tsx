import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Plus, Smartphone, Tags, Trash2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui';
import {
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
} from '@/api/apiSlice';
import { queryErrorMessage, queryFieldError } from '@/api/errors';
import { useAllNumbers, useCategories } from '@/api/hooks';
import {
  AdminEmptyState,
  AdminPageHeader,
  ConfirmDialog,
  FormFieldError,
} from '@/features/admin/components';
import { formatDate, pluralizeRu } from '@/lib/utils';
import type { Category } from '@/types';

/**
 * Справочник категорий номеров. Категории создаются здесь, попадают в форму
 * номера и в фильтры витрины. Категорию с номерами удалить нельзя — сначала
 * нужно перенести или удалить номера (сервер вернёт 409, UI покажет алерт).
 */
export default function AdminCategoriesPage() {
  const categories = useCategories();
  const numbers = useAllNumbers();
  const [createCategory, createState] = useCreateCategoryMutation();
  const [deleteCategory, deleteState] = useDeleteCategoryMutation();

  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  const counts = new Map<string, number>();
  for (const number of numbers.items) {
    counts.set(number.category, (counts.get(number.category) ?? 0) + 1);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setFormError('Название категории — минимум 2 символа');
      return;
    }
    try {
      await createCategory({ name: trimmed }).unwrap();
      setName('');
      toast.success(`Категория «${trimmed}» добавлена — она уже на сайте`);
    } catch (error) {
      setFormError(queryErrorMessage(error as never, 'Не удалось добавить категорию'));
      const fieldError = queryFieldError(error as never, 'name');
      if (fieldError) setFormError(fieldError);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    try {
      await deleteCategory(pendingDelete.id).unwrap();
      toast.success(`Категория «${pendingDelete.name}» удалена`);
    } catch (error) {
      toast.error(queryErrorMessage(error as never, 'Не удалось удалить категорию'));
    } finally {
      setPendingDelete(null);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Категории"
        description="Справочник категорий номеров. Категории видны на витрине в фильтрах и в карточке номера."
      >
        <Link to="/admin/numbers/new" className={buttonVariants({ variant: 'outline' })}>
          <Plus className="size-4" aria-hidden />
          Добавить номер
        </Link>
      </AdminPageHeader>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Tags className="size-5 text-brand-600" aria-hidden />
              Новая категория
            </CardTitle>
            <CardDescription>
              Название увидит посетитель: например «серебро» или «золото».
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} noValidate className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="category-name">Название</Label>
                <Input
                  id="category-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Например, серебро"
                  maxLength={40}
                  aria-invalid={formError ? true : undefined}
                />
                <FormFieldError message={formError ?? undefined} />
              </div>
              <Button type="submit" className="w-full" disabled={createState.isLoading}>
                <Plus className="size-4" aria-hidden />
                {createState.isLoading ? 'Добавляем…' : 'Добавить категорию'}
              </Button>
            </form>

            <p className="mt-4 rounded-lg bg-canvas px-3 py-2.5 text-xs leading-relaxed text-ink-muted">
              Удалить категорию с номерами нельзя: сначала перенесите номера в другую
              категорию или удалите их.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-ink">Все категории</h2>
            <span className="text-sm font-semibold text-ink-muted">
              {categories.items.length}{' '}
              {pluralizeRu(categories.items.length, ['категория', 'категории', 'категорий'])}
            </span>
          </div>

          {categories.isLoading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-20 w-full rounded-card" />
              ))}
            </div>
          ) : categories.isError ? (
            <div className="rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              {categories.errorMessage ?? 'Не удалось загрузить категории'}
            </div>
          ) : categories.items.length === 0 ? (
            <AdminEmptyState
              icon={Layers}
              title="Категорий пока нет"
              description="Добавьте первую категорию — без неё нельзя создать номер."
            />
          ) : (
            <ul className="space-y-2">
              {categories.items.map((category) => {
                const used = counts.get(category.name) ?? 0;
                return (
                  <li
                    key={category.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-base font-extrabold text-ink">
                        {category.name}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-ink-muted">
                        {used} {pluralizeRu(used, ['номер', 'номера', 'номеров'])} · создана{' '}
                        {formatDate(category.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/admin/numbers?category=${encodeURIComponent(category.name)}`}
                        className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                      >
                        <Smartphone className="size-4" aria-hidden />
                        Номера
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-ink-muted hover:bg-red-50 hover:text-red-700"
                        disabled={deleteState.isLoading}
                        onClick={() => {
                          if (used > 0) {
                            toast.error(
                              `Нельзя удалить «${category.name}»: в категории ${used} ${
                                used === 1 ? 'номер' : 'номеров'
                              }. Сначала перенесите или удалите номера.`,
                            );
                            return;
                          }
                          setPendingDelete(category);
                        }}
                      >
                        <Trash2 className="size-4" aria-hidden />
                        Удалить
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Удалить категорию «${pendingDelete?.name ?? ''}»?`}
        description="Категория исчезнет из фильтров витрины и из формы номера. Действие нельзя отменить."
        confirmLabel="Удалить категорию"
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
