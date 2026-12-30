import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Image as ImageIcon, Plus, ShieldAlert, Trash2, Upload } from 'lucide-react';
import {
  DELIVERY_CAMPUS_LOCATIONS,
  SERVICE_LOCATIONS,
  formatBDT,
  isDeliveryCategoryId,
} from '../lib/constants';
import { createTaskWithFee, fetchCategories } from '../lib/firestore-api';
import { compressTaskImageFile } from '../lib/profile-media';
import { useAuth } from '../lib/auth';
import { usePreferences } from '../lib/preferences';
import type { Category, TaskAttachment } from '../types/domain';
import { Avatar, Button, Field, Input, Select, StatusText, Textarea, VerifiedLabel } from '../components/ui';

export function PostTaskPage() {
  const { firebaseUser, isGuest, profile, settings, openSignInModal, signInGoogle } = useAuth();
  const { t, language, activeRole, setActiveRole } = usePreferences();
  const navigate = useNavigate();

  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('presentation-slides');
  const [budget, setBudget] = useState('500');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [location, setLocation] = useState<string>(DELIVERY_CAMPUS_LOCATIONS[0]);
  const isDeliveryTask = isDeliveryCategoryId(categoryId);
  const availableLocations = isDeliveryTask ? DELIVERY_CAMPUS_LOCATIONS : SERVICE_LOCATIONS;

  useEffect(() => {
    if (isDeliveryTask && !(DELIVERY_CAMPUS_LOCATIONS as readonly string[]).includes(location)) {
      setLocation(DELIVERY_CAMPUS_LOCATIONS[0]);
    }
  }, [isDeliveryTask, location]);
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
  const selectedCat = categories.find((c) => c.id === categoryId);

  if (!firebaseUser && !isGuest) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
          Sign in to post a task
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
          Create a free account to describe what you need done and pick a solver who applies.
        </p>
        <Button onClick={() => void signInGoogle()}>Sign in with Google</Button>
      </div>
    );
  }

  if (firebaseUser && activeRole === 'solver') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-5">
        <div className="mx-auto w-12 h-12 rounded-full bg-[#D1FAE5] dark:bg-[#1C2C26] text-[#087F5B] dark:text-[#34D399] flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
            {language === 'bn'
              ? 'সলভাররা কোনো কাজ বা সার্ভিস পোস্ট করতে পারেন না'
              : 'Solvers cannot post or offer services'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
            {language === 'bn'
              ? 'সলভার মোডে আপনি শুধু অন্যদের পোস্ট করা কাজ দেখে আবেদন করতে পারবেন। নিজের কাজ পোস্ট করতে চাইলে সিকার মোডে যান।'
              : 'In Solver mode, you can only browse and apply to tasks posted by others. Only Seekers can post a task request.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => navigate('/explore')}>
            {language === 'bn' ? 'উন্মুক্ত কাজ দেখুন' : 'Browse Open Tasks'}
          </Button>
          <Button variant="secondary" onClick={() => setActiveRole('requester')}>
            {language === 'bn' ? 'সিকার মোডে যান' : 'Switch to Seeker Mode'}
          </Button>
        </div>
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
      setError('Maximum 3 image attachments are allowed per request.');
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
      setError('Maximum 5 attachments allowed per request.');
      return;
    }
    const imageCount = attachments.filter((a) => a.type === 'image').length;
    if (imageCount >= 3) {
      setError('Maximum 3 image attachments are allowed per request.');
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
      return `Minimum expected budget is ${formatBDT(settings.minBudget)}.`;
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
    if (activeRole === 'solver') {
      setError('Solvers cannot post or offer services. Switch to Seeker mode to post a task.');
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
    if (activeRole === 'solver') {
      setError('Solvers cannot post or offer services. Switch to Seeker mode to post a task.');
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
        settings: { ...settings, postingFeePercent: 0, applicationFeePercent: 0 },
        asDraft,
      });
      navigate(`/tasks/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish request.');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">{t.postTask}</h1>
        <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] mt-1">
          Tell people what you need done, set a budget, and pick a solver who applies. Free to post.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleOpenConfirm}
          className="lg:col-span-7 bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-5"
        >
          <Field label="Request title" hint="Keep it clear and specific (4–140 characters).">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              placeholder="e.g., Make a 12-slide presentation deck or deliver a parcel to Dhanmondi"
              required
            />
          </Field>

          <Field label="Detailed description" hint="Include requirements, expected outcome, and helpful details.">
            <Textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={3000}
              placeholder="Explain what needs to be done, any references, and how you would like updates..."
              required
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Category">
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === 'bn' ? c.nameBn : c.nameEn}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label={`Expected budget in BDT (min ৳${settings.minBudget})`}
              hint="Agreed and settled directly between you and your provider."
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

            <Field
              label={
                isDeliveryTask
                  ? 'Delivery location (Southeast University Campus only)'
                  : 'Location (Southeast University Campus)'
              }
              hint={
                isDeliveryTask
                  ? 'Deliveries are only available inside Southeast University Campus.'
                  : 'In-person handoffs are limited to Southeast University Campus.'
              }
            >
              <Select value={location} onChange={(e) => setLocation(e.target.value)}>
                {availableLocations.map((loc) => (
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
                <h3 className="text-sm font-medium text-[#064E3B] dark:text-[#ECFDF5]">
                  Optional photos &amp; reference links (max 3 photos)
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  Upload JPG, PNG, or WebP photos directly, or add reference links.
                </p>
              </div>
              <div>
                <input
                  ref={taskImgInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleUploadTaskImage(e)}
                  className="hidden"
                  aria-label="Upload reference image"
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
                  placeholder="Label (e.g., Brief PDF)"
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
                    className="flex items-center justify-between gap-2 text-xs text-[#064E3B] dark:text-[#ECFDF5] py-1.5 border-b border-[#E2E8E5] dark:border-[#344A40] last:border-b-0"
                  >
                    <span className="flex items-center gap-2 truncate">
                      {att.type === 'image' && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(att.url) ? (
                        <img
                          src={att.url}
                          alt={att.name}
                          className="w-8 h-8 rounded object-cover shrink-0 border border-[#E2E8E5] dark:border-[#344A40]"
                        />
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

          <div className="rounded-lg bg-[#D1FAE5]/40 dark:bg-[#1C2C26]/50 border border-[#E2E8E5] dark:border-[#344A40] p-4 text-xs text-[#064E3B] dark:text-[#ECFDF5]">
            Posting a task and picking a solver are completely free. You agree on final payment directly with the person you choose.
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <Button type="button" variant="secondary" disabled={submitting} onClick={() => void handlePublish(true)}>
              Save as Draft
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Publishing...' : 'Review & Publish'}
            </Button>
          </div>
        </form>

        {/* Live Preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          <div className="text-xs font-medium text-[#64748B] dark:text-[#A7B9B0]">
            Live preview
          </div>
          <div className="bg-white dark:bg-[#1C2C26] border border-[#E2E8E5] dark:border-[#344A40] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#A7B9B0]">
              <span className="font-medium text-[#087F5B] dark:text-[#34D399]">
                {selectedCat ? (language === 'bn' ? selectedCat.nameBn : selectedCat.nameEn) : 'Category'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Just now</span>
              <span aria-hidden="true">·</span>
              <StatusText status="open" />
            </div>
            <h2 className="text-xl font-semibold text-[#064E3B] dark:text-[#ECFDF5] break-words">
              {title.trim() || 'Your request title will appear here'}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-[#A7B9B0] whitespace-pre-line leading-relaxed break-words">
              {description.trim() || 'Describe what you need help with, expected outcome, and any helpful instructions.'}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B] dark:text-[#A7B9B0] tabular-nums">
              <span>Due {deadline || 'YYYY-MM-DD'}</span>
              {location && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{location}</span>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-[#E2E8E5] dark:border-[#344A40] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Avatar src={profile?.photoURL} name={profile?.displayName || 'You'} size="sm" />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-[#064E3B] dark:text-[#ECFDF5]">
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
                <div className="text-xs text-[#64748B] dark:text-[#A7B9B0]">
                  Expected budget
                </div>
              </div>
            </div>
          </div>

          {confirmOpen && (
            <div className="bg-white dark:bg-[#1C2C26] border border-[#087F5B] dark:border-[#34D399] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#064E3B] dark:text-[#ECFDF5]">
                Publish this task?
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#A7B9B0] leading-relaxed">
                Publishing is free. You can edit or delete this task before picking a solver.
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setConfirmOpen(false)}>
                  Back
                </Button>
                <Button size="sm" disabled={submitting} onClick={() => void handlePublish(false)}>
                  {submitting ? 'Publishing...' : 'Publish request'}
                </Button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
