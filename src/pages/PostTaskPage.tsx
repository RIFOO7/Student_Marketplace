import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  calculateFee,
  formatBDT,
} from '../lib/constants';
import { createTaskWithFee, fetchCategories } from '../lib/firestore-api';
import { compressTaskImageFile } from '../lib/profile-media';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import type { Category, TaskAttachment } from '../types/domain';
import { Avatar, Button, Field, Input, Select, StatusText, Textarea, VerifiedLabel } from '../components/ui';

export function PostTaskPage() {
  const { firebaseUser, isGuest, profile, wallet, settings, openSignInModal, signInGoogle } = useAuth();
  const { t, language } = usePreferences();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('academic');
  const [budget, setBudget] = useState('100');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [location, setLocation] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [attName, setAttName] = useState('');
  const [attUrl, setAttUrl] = useState('');
  const [attType, setAttType] = useState<'image' | 'document'>('document');
  const [uploadingImage, setUploadingImage] = useState(false);
  const taskImgInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    void fetchCategories().then((cats) => {
      const active = cats.filter((c) => c.active);
      setCategories(active);
      if (active.length > 0 && !active.some((c) => c.id === categoryId)) {
        setCategoryId(active[0].id);
      }
    });
  }, [categoryId]);

  const budgetNum = Number(budget || 0);
  const postingFee = calculateFee(budgetNum, settings.postingFeePercent);
  const selectedCat = categories.find((c) => c.id === categoryId);
  const currentBalance = wallet?.balance ?? 0;

  if (!firebaseUser && !isGuest) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">Sign in to post a task</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Only verified accounts can post tasks. University emails receive 5 free welcome tokens.
        </p>
        <Button onClick={() => void signInGoogle()}>Sign in with Google</Button>
      </div>
    );
  }

  const handleAddAttachment = () => {
    if (!attName.trim() || !attUrl.trim()) return;
    if (!/^https?:\/\//i.test(attUrl.trim())) {
      setError('Attachment URL must start with http:// or https://');
      return;
    }
    const imageCount = attachments.filter((a) => a.type === 'image').length;
    if (attType === 'image' && imageCount >= 3) {
      setError('Maximum 3 image attachments are allowed per task.');
      return;
    }
    setError('');
    setAttachments((prev) => [
      ...prev,
      { name: attName.trim(), type: attType, sizeLabel: 'External link', url: attUrl.trim() },
    ]);
    setAttName('');
    setAttUrl('');
  };

  const handleUploadTaskImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (attachments.length >= 5) {
      setError('Maximum 5 attachments allowed per task.');
      return;
    }
    const imageCount = attachments.filter((a) => a.type === 'image').length;
    if (imageCount >= 3) {
      setError('Maximum 3 image attachments are allowed per task.');
      return;
    }
    setUploadingImage(true);
    setError('');
    try {
      const { dataUrl, sizeLabel } = await compressTaskImageFile(file);
      const safeName = file.name.trim().slice(0, 60) || `Photo ${imageCount + 1}`;
      setAttachments((prev) => [
        ...prev,
        { name: safeName, type: 'image', sizeLabel, url: dataUrl },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not attach image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const validate = () => {
    if (title.trim().length < 4) return 'Title must be at least 4 characters.';
    if (description.trim().length < 10) return 'Please provide a detailed description (at least 10 characters).';
    if (!Number.isFinite(budgetNum) || budgetNum < settings.minBudget) {
      return `Minimum budget is ${formatBDT(settings.minBudget)}.`;
    }
    if (!deadline) return 'Please choose a deadline.';
    return '';
  };

  const handleOpenConfirm = (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      openSignInModal('/post-task');
      return;
    }
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setConfirmOpen(true);
  };

  const handlePublish = async (asDraft = false) => {
    if (!firebaseUser) {
      openSignInModal('/post-task');
      return;
    }
    if (!profile) return;
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const id = await createTaskWithFee({
        title,
        description,
        categoryId,
        categoryName: selectedCat?.nameEn || categoryId,
        budget: budgetNum,
        deadline,
        location,
        attachments,
        profile,
        settings,
        asDraft,
      });
      navigate(`/tasks/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish task.');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.postTask}</h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
            Fill in the details on the left and preview how your task will appear to SEU students on the right.
          </p>
        </div>
        <div className="text-sm text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
          Wallet balance: <span className="font-semibold text-[#1F2937] dark:text-[#ECFDF5]">{currentBalance} tokens</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleOpenConfirm}
          className="lg:col-span-7 bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-5"
        >
          <Field label="Task title" hint="Keep it clear and specific (4–140 characters).">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              placeholder="e.g., Format 12-page Physics Lab Report & plots in Word"
              required
            />
          </Field>

          <Field label="Detailed description" hint="Include deliverables, format requirements, and expectations.">
            <Textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={3000}
              placeholder="Explain what needs to be done, any references, and how completion proof should be submitted..."
              required
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Category (required)">
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === 'bn' ? c.nameBn : c.nameEn}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label={`Budget in BDT (min ৳${settings.minBudget})`}
              hint="No maximum limit. Paid directly to the worker on completion."
            >
              <Input
                type="number"
                min={settings.minBudget}
                step={1}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Deadline">
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
            </Field>

            <Field label="Location (optional)">
              <Select value={location} onChange={(e) => setLocation(e.target.value)}>
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {/* Optional attachments */}
          <div className="space-y-3 pt-2 border-t border-[#E2E8E5] dark:border-[#344A40]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium text-[#1F2937] dark:text-[#ECFDF5]">
                  Optional photos &amp; reference links (max 3 photos)
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  Upload JPG, PNG, or WebP photos directly, or paste external doc links.
                </p>
              </div>
              <div>
                <input
                  ref={taskImgInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleUploadTaskImage(e)}
                  className="hidden"
                  aria-label="Upload task image"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={uploadingImage || attachments.filter((a) => a.type === 'image').length >= 3}
                  onClick={() => taskImgInputRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload photo'}</span>
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-3">
                <Select value={attType} onChange={(e) => setAttType(e.target.value as 'image' | 'document')}>
                  <option value="document">Document</option>
                  <option value="image">Photo</option>
                </Select>
              </div>
              <div className="sm:col-span-4">
                <Input
                  value={attName}
                  onChange={(e) => setAttName(e.target.value)}
                  placeholder="Label (e.g., Rubric PDF)"
                />
              </div>
              <div className="sm:col-span-4">
                <Input
                  value={attUrl}
                  onChange={(e) => setAttUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>
              <div className="sm:col-span-1">
                <Button type="button" variant="secondary" onClick={handleAddAttachment} className="w-full px-0">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {attachments.length > 0 && (
              <ul className="space-y-1.5">
                {attachments.map((att, idx) => (
                  <li
                    key={`${att.name}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs text-[#1F2937] dark:text-[#ECFDF5] py-1.5 border-b border-[#E2E8E5] dark:border-[#344A40] last:border-b-0"
                  >
                    <span className="flex items-center gap-2 truncate">
                      {att.type === 'image' && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(att.url) ? (
                        <img src={att.url} alt={att.name} className="w-8 h-8 rounded object-cover shrink-0 border border-[#E2E8E5] dark:border-[#344A40]" />
                      ) : att.type === 'image' ? (
                        <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{att.name}</span>
                      <span className="text-[11px] text-[#64748B] dark:text-[#A7B9B0] shrink-0">({att.sizeLabel})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#DC2626] hover:underline ml-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && <p className="text-sm text-[#DC2626] dark:text-[#FCA5A5]">{error}</p>}

          {/* Fee Summary */}
          <div className="rounded-lg bg-[#F8FAF8] dark:bg-[#16241F] border border-[#E2E8E5] dark:border-[#344A40] p-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#64748B] dark:text-[#A7B9B0]">Posting fee ({settings.postingFeePercent}%)</span>
              <span className="font-semibold text-[#1F2937] dark:text-[#ECFDF5] tabular-nums">
                {postingFee} tokens (৳{postingFee})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B] dark:text-[#A7B9B0]">Solver application fee</span>
              <span className="text-[#087F5B] dark:text-[#34D399] font-medium">Free (0 tokens)</span>
            </div>
            {currentBalance < postingFee && (
              <p className="text-xs text-[#B45309] dark:text-[#FCD34D] pt-1">
                Insufficient tokens to publish right now. You can save as draft or request a top-up in Wallet.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <Button type="button" variant="secondary" disabled={submitting} onClick={() => void handlePublish(true)}>
              Save as Draft
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Review & Publish Task'}
            </Button>
          </div>
        </form>

        {/* Live Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">
            Live preview (as SEU students see it)
          </div>
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
              <span>{selectedCat ? (language === 'bn' ? selectedCat.nameBn : selectedCat.nameEn) : 'Category'}</span>
              <span aria-hidden="true">·</span>
              <span>Just now</span>
              <span aria-hidden="true">·</span>
              <StatusText status="open" />
            </div>
            <h2 className="text-xl font-semibold text-[#1F2937] dark:text-[#ECFDF5] break-words">
              {title.trim() || 'Your task title will appear here'}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] whitespace-pre-line leading-relaxed break-words">
              {description.trim() || 'Describe what you need help with, deliverables, and any helpful instructions.'}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
              <span>Due {deadline || 'YYYY-MM-DD'}</span>
              {location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{location}</span>
                </>
              )}
              {profile?.department && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.department}</span>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Avatar src={profile?.photoURL} name={profile?.displayName || 'Student'} size="sm" />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-[#1F2937] dark:text-[#ECFDF5]">
                    <span>{profile?.displayName || 'You'}</span>
                    {(profile?.isUniversityVerified || profile?.isIdVerified) && <VerifiedLabel compact />}
                  </div>
                  <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">{profile?.semester}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-[#087F5B] dark:text-[#34D399] tabular-nums">
                  {formatBDT(budgetNum || 0)}
                </div>
                <div className="text-xs text-[#087F5B] dark:text-[#34D399] font-medium">
                  Free to apply
                </div>
              </div>
            </div>
          </div>

          {confirmOpen && (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#087F5B] dark:border-[#10B981] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#1F2937] dark:text-[#ECFDF5]">Confirm task publication</h3>
              <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
                Publishing deducts <span className="font-semibold text-[#1F2937] dark:text-[#ECFDF5]">{postingFee} tokens</span> from your wallet. You can edit this task until a worker accepts. No cancellation after acceptance.
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(false)}>
                  Back
                </Button>
                <Button size="sm" disabled={submitting || currentBalance < postingFee} onClick={() => void handlePublish(false)}>
                  {submitting ? 'Publishing...' : `Pay ${postingFee} tokens & publish`}
                </Button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
