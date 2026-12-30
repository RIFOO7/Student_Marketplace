import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  calculateCompletionReward,
  calculateFee,
  DEFAULT_CATEGORIES,
  SEU_CAMPUS_CENTER,
  isValidUsernameHandle,
  LEGACY_DEFAULT_CATEGORY_IDS,
  normalizeUsername,
} from './constants';
import {
  formatFileSize,
  reassembleBase64ChunksToBlob,
  sliceFileIntoBase64Chunks,
} from './chat-media';
import type {
  AdminAuditLog,
  AdminRecord,
  AdminRole,
  AppNotification,
  ApplicationItem,
  Category,
  CategorySuggestion,
  ChatMessage,
  Conversation,
  DeliveryStatus,
  DeliveryTracking,
  DisputeItem,
  DisputeStatus,
  PaymentMethod,
  PaymentRecord,
  PlatformSettings,
  ReportItem,
  ReportStatus,
  ReportTargetType,
  ReviewItem,
  StudentVerification,
  TaskAttachment,
  TaskComment,
  TaskItem,
  TokenTransaction,
  UserProfile,
} from '../types/domain';

// ---- Categories ----
export async function fetchCategories(): Promise<Category[]> {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50)));
    if (snap.empty) {
      return DEFAULT_CATEGORIES.map((c) => ({ ...c, createdAt: null }));
    }
    const existing = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
      .filter((c) => !LEGACY_DEFAULT_CATEGORY_IDS.has(c.id));
    const existingIds = new Set(existing.map((c) => c.id));
    const missing = DEFAULT_CATEGORIES.filter((c) => !existingIds.has(c.id)).map((c) => ({
      ...c,
      createdAt: null,
    }));
    return [...existing, ...missing].sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch {
    return DEFAULT_CATEGORIES.map((c) => ({ ...c, createdAt: null }));
  }
}

export async function seedDefaultCategories(): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const c of DEFAULT_CATEGORIES) {
      batch.set(doc(db, 'categories', c.id), { ...c, createdAt: serverTimestamp() });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }
}

export async function submitCategorySuggestion(payload: {
  name: string;
  reason: string;
  suggestedBy: string;
  suggestedByName: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'category_suggestions'), {
      ...payload,
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'category_suggestions');
  }
}

export async function fetchPublicProfiles(uids: string[]): Promise<Record<string, UserProfile>> {
  const unique = Array.from(new Set(uids.filter(Boolean)));
  if (unique.length === 0) return {};
  const entries = await Promise.all(
    unique.map(async (uid) => {
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        return snap.exists() ? ([uid, snap.data() as UserProfile] as const) : null;
      } catch {
        return null;
      }
    }),
  );
  const map: Record<string, UserProfile> = {};
  for (const entry of entries) {
    if (entry) map[entry[0]] = entry[1];
  }
  return map;
}

// ---- Tasks ----
export async function fetchTasks(maxCount = 80): Promise<TaskItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'tasks'), orderBy('createdAt', 'desc'), limit(maxCount)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TaskItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tasks');
  }
}

export async function fetchTaskById(taskId: string): Promise<TaskItem | null> {
  try {
    const snap = await getDoc(doc(db, 'tasks', taskId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<TaskItem, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `tasks/${taskId}`);
  }
}

export async function createTaskWithFee(input: {
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  budget: number;
  deadline: string;
  location: string;
  attachments: TaskAttachment[];
  profile: UserProfile;
  settings: PlatformSettings;
  asDraft?: boolean;
}): Promise<string> {
  const { profile, settings } = input;
  const postingFee = input.asDraft ? 0 : calculateFee(input.budget, settings.postingFeePercent);
  const applicationFee = 0;
  const taskRef = doc(collection(db, 'tasks'));
  const walletRef = doc(db, 'wallets', profile.uid);

  try {
    await runTransaction(db, async (tx) => {
      // Free Initial Launch: skip wallet/ledger reads and deductions when postingFee is 0
      if (!input.asDraft && postingFee > 0) {
        const wSnap = await tx.get(walletRef);
        if (!wSnap.exists()) {
          throw new Error('Wallet not initialized. Complete profile onboarding first.');
        }
        const currentBalance = Number(wSnap.data().balance || 0);
        if (currentBalance < postingFee) {
          throw new Error(`Insufficient tokens. You need ${postingFee} tokens (available: ${currentBalance}).`);
        }
        const newBal = currentBalance - postingFee;
        tx.update(walletRef, {
          balance: newBal,
          totalSpent: increment(postingFee),
          updatedAt: serverTimestamp(),
        });
        const txRef = doc(collection(db, 'token_transactions'));
        tx.set(txRef, {
          userId: profile.uid,
          type: 'post_fee',
          amount: -postingFee,
          balanceAfter: newBal,
          description: `Task posting fee (${settings.postingFeePercent}% of ৳${input.budget}): ${input.title}`,
          relatedTaskId: taskRef.id,
          actorId: profile.uid,
          createdAt: serverTimestamp(),
        });
      }

      tx.set(taskRef, {
        title: input.title.trim(),
        description: input.description.trim(),
        categoryId: input.categoryId,
        categoryName: input.categoryName,
        department: profile.department || 'General / Everyday Services',
        budget: Number(input.budget),
        deadline: input.deadline,
        location: input.location.trim(),
        attachments: input.attachments.slice(0, 5),
        customerId: profile.uid,
        customerName: profile.displayName,
        customerAvatar: profile.photoURL || '',
        customerRating: profile.ratingAvg || 0,
        customerVerified: profile.isIdVerified || profile.isUniversityVerified,
        status: input.asDraft ? 'draft' : 'open',
        assignedWorkerId: '',
        assignedWorkerName: '',
        applicantCount: 0,
        postingFee,
        applicationFee,
        submissionNote: '',
        submissionUrl: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (!input.asDraft) {
        tx.update(doc(db, 'users', profile.uid), {
          postedTasksCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
    });
    return taskRef.id;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Insufficient tokens') || error.message.includes('Wallet not initialized'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, 'tasks');
  }
}

export async function updateTaskDetails(
  taskId: string,
  updates: Partial<Pick<TaskItem, 'title' | 'description' | 'categoryId' | 'categoryName' | 'budget' | 'deadline' | 'location' | 'status'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
  }
}

export async function deleteUnengagedTask(task: TaskItem, actorId: string): Promise<number> {
  if (!['draft', 'open', 'cancelled'].includes(task.status)) {
    throw new Error('Cannot delete a task once work has started.');
  }
  if (task.applicantCount > 0 || task.assignedWorkerId) {
    throw new Error('Cannot delete a task after someone has applied or been assigned.');
  }

  try {
    // Double-check no application docs exist for this task
    const appsSnap = await getDocs(
      query(
        collection(db, 'applications'),
        where('taskId', '==', task.id),
        where('customerId', '==', actorId),
        limit(1),
      ),
    );
    if (!appsSnap.empty) {
      throw new Error('Cannot delete a task that already has applications.');
    }

    let refundedFee = 0;
    const taskRef = doc(db, 'tasks', task.id);
    const walletRef = doc(db, 'wallets', actorId);

    await runTransaction(db, async (tx) => {
      const tSnap = await tx.get(taskRef);
      if (!tSnap.exists()) return;
      const tData = tSnap.data() as TaskItem;
      if (tData.customerId !== actorId) {
        throw new Error('Only the owner can delete this post.');
      }
      if (!['draft', 'open', 'cancelled'].includes(tData.status) || Number(tData.applicantCount || 0) > 0 || tData.assignedWorkerId) {
        throw new Error('Cannot delete a task after someone has engaged.');
      }

      const feeToRefund = tData.status === 'open' ? Number(tData.postingFee || 0) : 0;
      if (feeToRefund > 0) {
        const wSnap = await tx.get(walletRef);
        if (wSnap.exists()) {
          const nextBal = Number(wSnap.data().balance || 0) + feeToRefund;
          tx.update(walletRef, {
            balance: nextBal,
            totalEarned: increment(feeToRefund),
            updatedAt: serverTimestamp(),
          });
          tx.set(doc(collection(db, 'token_transactions')), {
            userId: actorId,
            type: 'refund',
            amount: feeToRefund,
            balanceAfter: nextBal,
            description: `Posting fee refund: deleted "${tData.title}"`,
            relatedTaskId: task.id,
            actorId,
            createdAt: serverTimestamp(),
          });
          refundedFee = feeToRefund;
        }
      }

      tx.delete(taskRef);
    });

    return refundedFee;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Cannot delete') || error.message.includes('Only the owner'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.DELETE, `tasks/${task.id}`);
  }
}

export async function adminDeleteTask(
  taskId: string,
  adminUid: string,
  adminEmail: string,
  title: string,
): Promise<void> {
  try {
    const [commentsSnap, appsSnap, trackingSnap] = await Promise.all([
      getDocs(query(collection(db, 'tasks', taskId, 'comments'), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'applications'), where('taskId', '==', taskId), limit(100))).catch(() => null),
      getDoc(doc(db, 'delivery_tracking', taskId)).catch(() => null),
    ]);

    const batch = writeBatch(db);
    commentsSnap?.docs.forEach((d) => batch.delete(d.ref));
    appsSnap?.docs.forEach((d) => batch.delete(d.ref));
    if (trackingSnap?.exists()) {
      batch.delete(trackingSnap.ref);
    }
    batch.delete(doc(db, 'tasks', taskId));
    batch.set(doc(collection(db, 'admin_audit_logs')), {
      adminUid,
      adminEmail,
      action: 'delete_task',
      targetType: 'task',
      targetId: taskId,
      reason: `Deleted task "${title.slice(0, 120)}"`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
  }
}

export async function deleteTaskComment(taskId: string, commentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tasks', taskId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}/comments/${commentId}`);
  }
}

// Cancel BEFORE worker acceptance — full application fee refund to all pending applicants
export async function cancelOpenTaskWithRefunds(task: TaskItem, actorId: string): Promise<number> {
  if (!['draft', 'open', 'in_review'].includes(task.status)) {
    throw new Error('Cannot cancel after a worker has been accepted.');
  }
  try {
    const appsSnap = await getDocs(
      query(collection(db, 'applications'), where('taskId', '==', task.id), where('status', '==', 'pending'), limit(50)),
    );
    const batch = writeBatch(db);
    batch.update(doc(db, 'tasks', task.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });

    let refundedCount = 0;
    for (const appDoc of appsSnap.docs) {
      const app = appDoc.data() as ApplicationItem;
      const refundAmount = Number(app.applicationFee || 0);
      if (refundAmount <= 0) {
        batch.update(appDoc.ref, { status: 'rejected', updatedAt: serverTimestamp() });
        continue;
      }
      batch.update(appDoc.ref, { status: 'refunded', updatedAt: serverTimestamp() });
      const wRef = doc(db, 'wallets', app.workerId);
      const wSnap = await getDoc(wRef);
      if (wSnap.exists()) {
        const nextBal = Number(wSnap.data().balance || 0) + refundAmount;
        batch.update(wRef, {
          balance: nextBal,
          totalEarned: increment(refundAmount),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'token_transactions')), {
          userId: app.workerId,
          type: 'refund',
          amount: refundAmount,
          balanceAfter: nextBal,
          description: `Full refund: customer cancelled "${task.title}"`,
          relatedTaskId: task.id,
          actorId,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'notifications')), {
          userId: app.workerId,
          type: 'token_refund',
          title: 'Application tokens refunded',
          body: `${refundAmount} tokens were refunded because "${task.title}" was cancelled.`,
          link: '/wallet',
          read: false,
          createdAt: serverTimestamp(),
        });
        refundedCount++;
      }
    }
    await batch.commit();
    return refundedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

// ---- Comments ----
export async function fetchTaskComments(taskId: string): Promise<TaskComment[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'tasks', taskId, 'comments'), orderBy('createdAt', 'asc'), limit(100)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TaskComment, 'id'>) }));
  } catch {
    return [];
  }
}

export async function postTaskComment(input: {
  taskId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'tasks', input.taskId, 'comments'), {
      ...input,
      content: input.content.trim(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tasks/${input.taskId}/comments`);
  }
}

// ---- Saved Tasks ----
export async function toggleSavedTask(userId: string, taskId: string, currentlySaved: boolean): Promise<boolean> {
  const saveId = `${userId}_${taskId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'saved_tasks', saveId));
      return false;
    }
    await setDoc(doc(db, 'saved_tasks', saveId), {
      userId,
      taskId,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `saved_tasks/${saveId}`);
  }
}

export async function fetchSavedTaskIds(userId: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'saved_tasks'), where('userId', '==', userId), limit(100)));
    return snap.docs.map((d) => String(d.data().taskId));
  } catch {
    return [];
  }
}

// ---- Applications ----
export async function applyToTaskWithFee(input: {
  task: TaskItem;
  profile: UserProfile;
  message: string;
}): Promise<string> {
  const { task, profile } = input;
  const appId = `${task.id}_${profile.uid}`;
  const convId = `${task.id}_${profile.uid}`;
  const appRef = doc(db, 'applications', appId);
  const convRef = doc(db, 'conversations', convId);
  const taskRef = doc(db, 'tasks', task.id);
  const pitch = input.message.trim();

  try {
    const existingConvSnap = await getDoc(convRef).catch(() => null);
    await runTransaction(db, async (tx) => {
      const existingApp = await tx.get(appRef);
      if (existingApp.exists()) {
        throw new Error('You have already requested to solve this task.');
      }
      const existingTask = await tx.get(taskRef);
      if (existingTask.exists() && existingTask.data()?.assignedWorkerId) {
        throw new Error('A solver has already been picked for this task.');
      }
      tx.set(appRef, {
        taskId: task.id,
        taskTitle: task.title,
        taskBudget: task.budget,
        customerId: task.customerId,
        workerId: profile.uid,
        workerName: profile.displayName,
        workerAvatar: profile.photoURL || '',
        workerDepartment: profile.department,
        workerSemester: profile.semester,
        workerRating: profile.ratingAvg || 0,
        workerCompletedTasks: profile.completedTasksCount || 0,
        workerVerified: profile.isIdVerified || profile.isUniversityVerified,
        message: pitch,
        applicationFee: 0,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.update(taskRef, {
        applicantCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      if (!existingConvSnap || !existingConvSnap.exists()) {
        tx.set(convRef, {
          taskId: task.id,
          taskTitle: task.title,
          participantIds: [task.customerId, profile.uid],
          participantNames: {
            [task.customerId]: task.customerName,
            [profile.uid]: profile.displayName,
          },
          customerId: task.customerId,
          workerId: profile.uid,
          lastMessage: pitch.slice(0, 200),
          lastSenderId: profile.uid,
          lastMessageAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        });
      }
      tx.set(doc(collection(db, 'notifications')), {
        userId: task.customerId,
        type: 'application',
        title: `New request on "${task.title}"`.slice(0, 140),
        body: `${profile.displayName} sent a request (not approved yet). Open Messages to review and approve.`.slice(0, 400),
        link: `/messages?conv=${convId}`,
        read: false,
        createdAt: serverTimestamp(),
      });
    });

    // Add the solver's request pitch as a chat message right after the conversation is committed
    await addDoc(collection(db, 'conversations', convId, 'messages'), {
      conversationId: convId,
      senderId: profile.uid,
      senderName: profile.displayName,
      text: pitch.slice(0, 2000),
      createdAt: serverTimestamp(),
    }).catch(() => undefined);

    return convId;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('already requested') ||
        error.message.includes('already been picked') ||
        error.message.includes('already applied') ||
        error.message.includes('Insufficient tokens') ||
        error.message.includes('Wallet not found'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `applications/${appId}`);
  }
}

export async function fetchApplicationsForTask(taskId: string, customerId: string): Promise<ApplicationItem[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'applications'),
        where('taskId', '==', taskId),
        where('customerId', '==', customerId),
        limit(50),
      ),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationItem, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchWorkerApplications(workerId: string): Promise<ApplicationItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'applications'), where('workerId', '==', workerId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationItem, 'id'>) }));
  } catch {
    return [];
  }
}

export async function acceptApplicant(
  task: TaskItem,
  selected: ApplicationItem,
  allApplicants: ApplicationItem[],
): Promise<string> {
  const convId = `${task.id}_${selected.workerId}`;
  const convRef = doc(db, 'conversations', convId);
  try {
    const existingConv = await getDoc(convRef);
    const batch = writeBatch(db);
    batch.update(doc(db, 'tasks', task.id), {
      status: 'assigned',
      assignedWorkerId: selected.workerId,
      assignedWorkerName: selected.workerName,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'applications', selected.id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    for (const app of allApplicants) {
      if (app.id !== selected.id && app.status === 'pending') {
        batch.update(doc(db, 'applications', app.id), {
          status: 'rejected',
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'notifications')), {
          userId: app.workerId,
          type: 'admin_notice',
          title: 'A solver was already picked',
          body: `A solver has already been picked for "${task.title}".`.slice(0, 400),
          link: `/tasks/${task.id}`,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    }
    if (existingConv.exists()) {
      batch.update(convRef, {
        lastMessage: 'Solver approved! You can coordinate details here.',
        lastSenderId: task.customerId,
        lastMessageAt: serverTimestamp(),
      });
    } else {
      batch.set(convRef, {
        taskId: task.id,
        taskTitle: task.title,
        participantIds: [task.customerId, selected.workerId],
        participantNames: {
          [task.customerId]: task.customerName,
          [selected.workerId]: selected.workerName,
        },
        customerId: task.customerId,
        workerId: selected.workerId,
        lastMessage: 'Solver approved! Start coordinating here.',
        lastSenderId: task.customerId,
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(collection(db, 'notifications')), {
      userId: selected.workerId,
      type: 'accepted',
      title: 'Solver request approved',
      body: `You were approved and picked for "${task.title}". Open chat to coordinate.`,
      link: `/messages?conv=${convId}`,
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    if (existingConv.exists()) {
      await addDoc(collection(db, 'conversations', convId, 'messages'), {
        conversationId: convId,
        senderId: task.customerId,
        senderName: task.customerName,
        text: 'Solver approved! You have been picked for this task. Let’s coordinate the details here.',
        createdAt: serverTimestamp(),
      });
    }
    return convId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

export async function approveSolverFromChat(
  task: TaskItem,
  workerId: string,
  workerName: string,
): Promise<string> {
  if (task.assignedWorkerId && task.assignedWorkerId !== workerId) {
    throw new Error('A solver has already been picked for this task.');
  }
  const allApps = await fetchApplicationsForTask(task.id, task.customerId);
  const targetApp = allApps.find((a) => a.workerId === workerId);
  if (targetApp) {
    return acceptApplicant(task, targetApp, allApps);
  }

  // Fallback if the conversation was started directly without a formal application doc
  const convId = `${task.id}_${workerId}`;
  const convRef = doc(db, 'conversations', convId);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'tasks', task.id), {
      status: 'assigned',
      assignedWorkerId: workerId,
      assignedWorkerName: workerName,
      updatedAt: serverTimestamp(),
    });
    for (const app of allApps) {
      if (app.status === 'pending') {
        batch.update(doc(db, 'applications', app.id), {
          status: 'rejected',
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'notifications')), {
          userId: app.workerId,
          type: 'admin_notice',
          title: 'A solver was already picked',
          body: `A solver has already been picked for "${task.title}".`.slice(0, 400),
          link: `/tasks/${task.id}`,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    }
    batch.update(convRef, {
      lastMessage: 'Solver approved! You can coordinate details here.',
      lastSenderId: task.customerId,
      lastMessageAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'notifications')), {
      userId: workerId,
      type: 'accepted',
      title: 'Solver request approved',
      body: `You were approved and picked for "${task.title}". Open chat to coordinate.`,
      link: `/messages?conv=${convId}`,
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    await addDoc(collection(db, 'conversations', convId, 'messages'), {
      conversationId: convId,
      senderId: task.customerId,
      senderName: task.customerName,
      text: 'Solver approved! You have been picked for this task. Let’s coordinate the details here.',
      createdAt: serverTimestamp(),
    });
    return convId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

export async function submitTaskWork(
  task: TaskItem,
  note: string,
  url: string,
  submissionImage?: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'tasks', task.id), {
      status: 'submitted',
      submissionNote: note.trim(),
      submissionUrl: url.trim(),
      ...(submissionImage !== undefined ? { submissionImage } : {}),
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'notifications')), {
      userId: task.customerId,
      type: 'submitted',
      title: 'Work submitted for review',
      body: `${task.assignedWorkerName} submitted proof for "${task.title}".`,
      link: `/tasks/${task.id}`,
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

export async function approveTaskCompletion(
  task: TaskItem,
  settings: PlatformSettings,
  actorId: string,
): Promise<number> {
  const reward = calculateCompletionReward(task.budget, settings.completionRewardPercent);
  const workerWalletRef = doc(db, 'wallets', task.assignedWorkerId);
  const workerRef = doc(db, 'users', task.assignedWorkerId);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'tasks', task.id), {
      status: 'completed',
      completedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(workerRef, {
      completedTasksCount: increment(1),
      updatedAt: serverTimestamp(),
    });

    if (reward > 0) {
      const wSnap = await getDoc(workerWalletRef);
      if (wSnap.exists()) {
        const nextBal = Number(wSnap.data().balance || 0) + reward;
        batch.update(workerWalletRef, {
          balance: nextBal,
          totalEarned: increment(reward),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(collection(db, 'token_transactions')), {
          userId: task.assignedWorkerId,
          type: 'reward',
          amount: reward,
          balanceAfter: nextBal,
          description: `Completion reward (${settings.completionRewardPercent}% of ৳${task.budget}): ${task.title}`,
          relatedTaskId: task.id,
          actorId,
          createdAt: serverTimestamp(),
        });
      }
    }

    batch.set(doc(collection(db, 'notifications')), {
      userId: task.assignedWorkerId,
      type: 'approved',
      title: 'Service approved & completed',
      body: `Your work on "${task.title}" was approved and marked completed.`,
      link: `/tasks/${task.id}`,
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return reward;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tasks/${task.id}`);
  }
}

// ---- Reviews ----
export async function submitReview(input: {
  taskId: string;
  taskTitle: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  role: 'customer' | 'worker';
  rating: number;
  comment: string;
}): Promise<void> {
  const reviewId = `${input.taskId}_${input.reviewerId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      ...input,
      comment: input.comment.trim(),
      createdAt: serverTimestamp(),
    });
    // Recalculate aggregate rating
    const snap = await getDocs(
      query(collection(db, 'reviews'), where('revieweeId', '==', input.revieweeId), limit(100)),
    );
    const total = snap.docs.reduce((acc, d) => acc + Number(d.data().rating || 0), 0);
    const count = snap.size;
    await updateDoc(doc(db, 'users', input.revieweeId), {
      ratingAvg: count > 0 ? Number((total / count).toFixed(2)) : 0,
      ratingCount: count,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

export async function fetchReviewsForUser(userId: string): Promise<ReviewItem[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'reviews'), where('revieweeId', '==', userId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) }));
  } catch {
    return [];
  }
}

// ---- Messaging ----
export async function ensureConversation(input: {
  taskId: string;
  taskTitle: string;
  customerId: string;
  customerName: string;
  workerId: string;
  workerName: string;
}): Promise<string> {
  const convId = `${input.taskId}_${input.workerId}`;
  try {
    const ref = doc(db, 'conversations', convId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        taskId: input.taskId,
        taskTitle: input.taskTitle,
        participantIds: [input.customerId, input.workerId],
        participantNames: {
          [input.customerId]: input.customerName,
          [input.workerId]: input.workerName,
        },
        customerId: input.customerId,
        workerId: input.workerId,
        lastMessage: 'Conversation started',
        lastMessageAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
    }
    return convId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `conversations/${convId}`);
  }
}

export async function sendChatMessage(input: {
  conversation: Conversation;
  senderId: string;
  senderName: string;
  text: string;
  sharedPhone?: string;
  attachment?: {
    name: string;
    type: 'image' | 'file';
    mimeType: string;
    sizeLabel: string;
    url: string;
    fileId?: string;
    sizeBytes?: number;
    chunkCount?: number;
  };
  voiceNote?: {
    mimeType: string;
    durationSec: number;
    url: string;
  };
  replyTo?: { id: string; senderName: string; text: string };
}): Promise<void> {
  const { conversation, senderId } = input;
  const recipientId = conversation.participantIds.find((id) => id !== senderId) || '';
  const msgPayload = {
    conversationId: conversation.id,
    senderId,
    senderName: input.senderName,
    text: input.text.trim(),
    ...(input.sharedPhone ? { sharedPhone: input.sharedPhone.trim() } : {}),
    ...(input.attachment
      ? {
          attachment: {
            name: input.attachment.name.slice(0, 160),
            type: input.attachment.type,
            mimeType: input.attachment.mimeType.slice(0, 100),
            sizeLabel: input.attachment.sizeLabel.slice(0, 32),
            url: input.attachment.url,
            ...(input.attachment.fileId ? { fileId: input.attachment.fileId } : {}),
            ...(typeof input.attachment.sizeBytes === 'number'
              ? { sizeBytes: input.attachment.sizeBytes }
              : {}),
            ...(typeof input.attachment.chunkCount === 'number'
              ? { chunkCount: input.attachment.chunkCount }
              : {}),
          },
        }
      : {}),
    ...(input.voiceNote
      ? {
          voiceNote: {
            mimeType: input.voiceNote.mimeType.slice(0, 64),
            durationSec: Math.min(120, Math.max(1, Math.round(input.voiceNote.durationSec))),
            url: input.voiceNote.url,
          },
        }
      : {}),
    ...(input.replyTo
      ? {
          replyTo: {
            id: input.replyTo.id,
            senderName: input.replyTo.senderName.slice(0, 100),
            text: input.replyTo.text.slice(0, 240),
          },
        }
      : {}),
    createdAt: serverTimestamp(),
  };

  const convRef = doc(db, 'conversations', conversation.id);
  try {
    await addDoc(collection(db, 'conversations', conversation.id, 'messages'), msgPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `conversations/${conversation.id}/messages`);
  }

  // Update conversation preview separately so a stricter conversation-update rule never blocks the message itself
  void updateDoc(convRef, {
    lastMessage: input.text.trim().slice(0, 120),
    lastMessageAt: serverTimestamp(),
    lastSenderId: senderId,
  }).catch(() => {
    // ignore if conversation preview update is blocked by older rules
  });

  // Update read/delivered/typing metadata separately so older published rules never block message delivery
  void updateDoc(convRef, {
    [`lastReadAt.${senderId}`]: serverTimestamp(),
    [`lastDeliveredAt.${senderId}`]: serverTimestamp(),
    ...(conversation.typingAt?.[senderId] ? { [`typingAt.${senderId}`]: deleteField() } : {}),
  }).catch(() => {
    // ignore if latest conversation metadata rules are not published yet
  });

  if (recipientId) {
    void addDoc(collection(db, 'notifications'), {
      userId: recipientId,
      type: 'message',
      title: `New message from ${input.senderName}`.slice(0, 140),
      body: input.text.trim().slice(0, 100),
      link: `/messages?conv=${conversation.id}`,
      read: false,
      createdAt: serverTimestamp(),
    }).catch(() => {
      // ignore notification errors so the message itself stays sent
    });
  }
}

export async function uploadChatFileChunks(input: {
  convId: string;
  uploaderId: string;
  file: File;
  type: 'image' | 'file';
  mimeType: string;
  onProgress?: (percent: number) => void;
}): Promise<{ fileId: string; sizeBytes: number; sizeLabel: string; chunkCount: number }> {
  const chunks = await sliceFileIntoBase64Chunks(input.file);
  const fileRef = doc(collection(db, 'conversations', input.convId, 'files'));
  const fileId = fileRef.id;
  const sizeLabel = formatFileSize(input.file.size);

  try {
    await setDoc(fileRef, {
      conversationId: input.convId,
      uploaderId: input.uploaderId,
      name: (input.file.name || 'file').slice(0, 160),
      type: input.type,
      mimeType: input.mimeType.slice(0, 100),
      sizeBytes: input.file.size,
      sizeLabel,
      chunkCount: chunks.length,
      createdAt: serverTimestamp(),
    });
    input.onProgress?.(5);

    for (let i = 0; i < chunks.length; i += 1) {
      await setDoc(doc(db, 'conversations', input.convId, 'files', fileId, 'chunks', String(i)), {
        index: i,
        data: chunks[i],
      });
      const pct = Math.min(99, Math.round(5 + ((i + 1) / chunks.length) * 94));
      input.onProgress?.(pct);
    }
    input.onProgress?.(100);
    return {
      fileId,
      sizeBytes: input.file.size,
      sizeLabel,
      chunkCount: chunks.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `conversations/${input.convId}/files/${fileId}`);
  }
}

export async function downloadChatFileBlob(input: {
  convId: string;
  fileId: string;
  mimeType: string;
  chunkCount?: number;
  onProgress?: (percent: number) => void;
}): Promise<Blob> {
  try {
    const total = Math.max(1, input.chunkCount || 1);
    const ordered: string[] = [];

    if (input.chunkCount && input.chunkCount > 0) {
      for (let i = 0; i < input.chunkCount; i += 1) {
        const snap = await getDoc(
          doc(db, 'conversations', input.convId, 'files', input.fileId, 'chunks', String(i)),
        );
        if (!snap.exists()) {
          throw new Error('This file is incomplete or unavailable.');
        }
        ordered.push(String(snap.data()?.data || ''));
        input.onProgress?.(Math.min(99, Math.round(((i + 1) / total) * 100)));
      }
    } else {
      const snap = await getDocs(
        query(
          collection(db, 'conversations', input.convId, 'files', input.fileId, 'chunks'),
          orderBy('index', 'asc'),
          limit(25),
        ),
      );
      if (snap.empty) {
        throw new Error('This file is unavailable.');
      }
      snap.docs.forEach((d) => ordered.push(String(d.data()?.data || '')));
    }

    input.onProgress?.(100);
    return reassembleBase64ChunksToBlob(ordered, input.mimeType);
  } catch (error) {
    if (error instanceof Error && error.message.includes('unavailable')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `conversations/${input.convId}/files/${input.fileId}`);
  }
}

export async function markConversationDelivered(convId: string, userId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'conversations', convId), {
      [`lastDeliveredAt.${userId}`]: serverTimestamp(),
    });
  } catch {
    // ignore if rules haven't been published yet or offline
  }
}

export async function markConversationRead(convId: string, userId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'conversations', convId), {
      [`lastReadAt.${userId}`]: serverTimestamp(),
      [`lastDeliveredAt.${userId}`]: serverTimestamp(),
    });
  } catch {
    // ignore if rules haven't been published yet or offline
  }
}

export async function setTypingStatus(
  convId: string,
  userId: string,
  isTyping: boolean,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'conversations', convId), {
      [`typingAt.${userId}`]: isTyping ? serverTimestamp() : deleteField(),
    });
  } catch {
    // ignore if rules haven't been published yet or offline
  }
}

export async function toggleMessageReaction(
  convId: string,
  msgId: string,
  userId: string,
  emoji: string | null,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'conversations', convId, 'messages', msgId), {
      [`reactions.${userId}`]: emoji ? emoji.slice(0, 16) : deleteField(),
    });
  } catch {
    // ignore if rules haven't been published yet or offline
  }
}

export async function updateUserPresence(userId: string, isOnline: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userId), {
      isOnline,
      lastActiveAt: serverTimestamp(),
    });
  } catch {
    // ignore if rules haven't been published yet or offline
  }
}

// ---- Wallet & Payments ----
export async function fetchUserTransactions(userId: string): Promise<TokenTransaction[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'token_transactions'), where('userId', '==', userId), limit(100)),
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TokenTransaction, 'id'>) }))
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | null)?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number } | null)?.seconds ?? 0;
        return tb - ta;
      });
  } catch {
    return [];
  }
}

export async function fetchUserPaymentRecords(userId: string): Promise<PaymentRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'payment_records'), where('userId', '==', userId), limit(50)),
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function submitPaymentRequest(input: {
  userId: string;
  userName: string;
  method: PaymentMethod;
  amountBdt: number;
  trxId: string;
  senderPhone: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'payment_records'), {
      ...input,
      tokensRequested: input.amountBdt,
      trxId: input.trxId.trim().toUpperCase(),
      senderPhone: input.senderPhone.trim(),
      status: 'pending',
      adminNote: '',
      verifiedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'payment_records');
  }
}

// ---- Reports, Disputes, Verification ----
export async function submitReport(input: {
  reporterId: string;
  reporterName: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'reports'), {
      ...input,
      status: 'pending',
      resolutionNote: '',
      assignedAdminId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reports');
  }
}

export async function openDispute(input: {
  task: TaskItem;
  openedBy: string;
  openedByName: string;
  reason: string;
  evidenceNote: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(collection(db, 'disputes')), {
      taskId: input.task.id,
      taskTitle: input.task.title,
      openedBy: input.openedBy,
      openedByName: input.openedByName,
      customerId: input.task.customerId,
      workerId: input.task.assignedWorkerId,
      reason: input.reason.trim(),
      evidenceNote: input.evidenceNote.trim(),
      status: 'open',
      decisionNote: '',
      resolvedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'tasks', input.task.id), {
      status: 'disputed',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'disputes');
  }
}

export async function submitStudentVerification(input: {
  userId: string;
  userName: string;
  department: string;
  semester: string;
  studentIdNumber: string;
  note: string;
  documentUrl: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'student_verifications'), {
      ...input,
      status: 'pending',
      adminNote: '',
      reviewedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'student_verifications');
  }
}

// ---- Notifications ----
export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', userId), limit(60)),
    );
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | null)?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number } | null)?.seconds ?? 0;
        return tb - ta;
      });
  } catch {
    return [];
  }
}

export async function markNotificationRead(notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notifId), { read: true });
  } catch {
    // ignore
  }
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', userId), where('read', '==', false), limit(50)),
    );
    const targets = snap.docs.filter((d) => (d.data() as { type?: string }).type !== 'message');
    if (targets.length === 0) return;
    const batch = writeBatch(db);
    targets.forEach((d) => batch.update(d.ref, { read: true }));
    await batch.commit();
  } catch {
    // ignore
  }
}

export async function markMessageNotificationsRead(
  userId: string,
  conversationId?: string,
): Promise<void> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('userId', '==', userId), where('read', '==', false), limit(50)),
    );
    const targets = snap.docs.filter((d) => {
      const data = d.data() as { type?: string; link?: string };
      if (data.type !== 'message') return false;
      if (!conversationId) return true;
      if (typeof data.link !== 'string') return false;
      const match = data.link.match(/[?&]conv=([^&]+)/);
      return Boolean(match?.[1] && decodeURIComponent(match[1]) === conversationId);
    });
    if (targets.length === 0) return;
    const batch = writeBatch(db);
    targets.forEach((d) => batch.update(d.ref, { read: true }));
    await batch.commit();
  } catch {
    // ignore
  }
}

// ---- Admin APIs ----
export async function writeAdminAuditLog(input: {
  adminUid: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'admin_audit_logs'), {
      ...input,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'admin_audit_logs');
  }
}

export async function adminFetchOverviewData() {
  const [users, tasks, applications, reviews, payments, reports, disputes, suggestions, verifs, txs, logs, admins] =
    await Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'tasks'), limit(200))),
      getDocs(query(collection(db, 'applications'), limit(200))).catch(() => ({ docs: [] })),
      getDocs(query(collection(db, 'reviews'), limit(200))).catch(() => ({ docs: [] })),
      getDocs(query(collection(db, 'payment_records'), limit(200))).catch(() => ({ docs: [] })),
      getDocs(query(collection(db, 'reports'), limit(100))),
      getDocs(query(collection(db, 'disputes'), limit(100))),
      getDocs(query(collection(db, 'category_suggestions'), limit(100))),
      getDocs(query(collection(db, 'student_verifications'), limit(100))),
      getDocs(query(collection(db, 'token_transactions'), limit(200))).catch(() => ({ docs: [] })),
      getDocs(query(collection(db, 'admin_audit_logs'), limit(100))),
      getDocs(query(collection(db, 'admins'), limit(50))),
    ]);

  return {
    users: users.docs.map((d) => d.data() as UserProfile),
    tasks: tasks.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TaskItem, 'id'>) })),
    applications: applications.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationItem, 'id'>) })),
    reviews: reviews.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewItem, 'id'>) })),
    payments: payments.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })),
    reports: reports.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportItem, 'id'>) })),
    disputes: disputes.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DisputeItem, 'id'>) })),
    suggestions: suggestions.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategorySuggestion, 'id'>) })),
    verifications: verifs.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentVerification, 'id'>) })),
    transactions: txs.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TokenTransaction, 'id'>) })),
    auditLogs: logs.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAuditLog, 'id'>) })),
    admins: admins.docs.map((d) => d.data() as AdminRecord),
  };
}

export async function adminDeleteReview(
  reviewId: string,
  adminUid: string,
  adminEmail: string,
  reason = 'Moderated by admin',
): Promise<void> {
  await deleteDoc(doc(db, 'reviews', reviewId));
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: 'DELETE_REVIEW',
    targetType: 'review',
    targetId: reviewId,
    reason,
  });
}

export async function adminToggleUserSuspension(
  targetUserId: string,
  suspended: boolean,
  reason: string,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  await updateDoc(doc(db, 'users', targetUserId), {
    isSuspended: suspended,
    suspensionReason: suspended ? reason : '',
    updatedAt: serverTimestamp(),
  });
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: suspended ? 'SUSPEND_USER' : 'RESTORE_USER',
    targetType: 'user',
    targetId: targetUserId,
    reason,
  });
}

export async function adminReviewVerification(
  verif: StudentVerification,
  approved: boolean,
  note: string,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'student_verifications', verif.id), {
    status: approved ? 'approved' : 'rejected',
    adminNote: note,
    reviewedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', verif.userId), {
    isIdVerified: approved,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'notifications')), {
    userId: verif.userId,
    type: 'admin_notice',
    title: approved ? 'Student ID verified' : 'Verification needs attention',
    body: approved
      ? 'Your SEU Student ID has been verified. A verification badge now appears on your profile.'
      : `Verification rejected: ${note}`,
    link: '/profile',
    read: false,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: approved ? 'APPROVE_ID_VERIFICATION' : 'REJECT_ID_VERIFICATION',
    targetType: 'user',
    targetId: verif.userId,
    reason: note || (approved ? 'Valid ID card' : 'Invalid submission'),
  });
}

export async function adminVerifyPayment(
  record: PaymentRecord,
  approved: boolean,
  note: string,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'payment_records', record.id), {
    status: approved ? 'verified' : 'rejected',
    adminNote: note,
    verifiedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
  if (approved) {
    const wRef = doc(db, 'wallets', record.userId);
    const wSnap = await getDoc(wRef);
    const curBal = wSnap.exists() ? Number(wSnap.data().balance || 0) : 0;
    const nextBal = curBal + record.tokensRequested;
    batch.set(
      wRef,
      {
        userId: record.userId,
        balance: nextBal,
        totalEarned: increment(record.tokensRequested),
        totalSpent: wSnap.exists() ? Number(wSnap.data().totalSpent || 0) : 0,
        welcomeGranted: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
    batch.set(doc(collection(db, 'token_transactions')), {
      userId: record.userId,
      type: 'purchase',
      amount: record.tokensRequested,
      balanceAfter: nextBal,
      description: `Verified ${record.method.toUpperCase()} purchase (TrxID: ${record.trxId})`,
      relatedTaskId: '',
      actorId: adminUid,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'notifications')), {
      userId: record.userId,
      type: 'token_purchase',
      title: 'Token purchase verified',
      body: `${record.tokensRequested} tokens added from your ${record.method.toUpperCase()} transfer (${record.trxId}).`,
      link: '/wallet',
      read: false,
      createdAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: approved ? 'VERIFY_PAYMENT' : 'REJECT_PAYMENT',
    targetType: 'payment_record',
    targetId: record.id,
    reason: note || `TrxID ${record.trxId}`,
  });
}

export async function adminAdjustTokens(
  targetUserId: string,
  delta: number,
  reason: string,
  adminUid: string,
  adminEmail: string,
): Promise<number> {
  const wRef = doc(db, 'wallets', targetUserId);
  const wSnap = await getDoc(wRef);
  const curBal = wSnap.exists() ? Number(wSnap.data().balance || 0) : 0;
  const nextBal = Math.max(0, curBal + delta);
  const batch = writeBatch(db);
  batch.set(
    wRef,
    {
      userId: targetUserId,
      balance: nextBal,
      totalEarned: wSnap.exists() ? Number(wSnap.data().totalEarned || 0) + Math.max(0, delta) : Math.max(0, delta),
      totalSpent: wSnap.exists() ? Number(wSnap.data().totalSpent || 0) : 0,
      welcomeGranted: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  batch.set(doc(collection(db, 'token_transactions')), {
    userId: targetUserId,
    type: 'admin_adjustment',
    amount: delta,
    balanceAfter: nextBal,
    description: `Admin adjustment: ${reason}`,
    relatedTaskId: '',
    actorId: adminUid,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: 'ADJUST_TOKENS',
    targetType: 'wallet',
    targetId: targetUserId,
    reason: `${delta >= 0 ? '+' : ''}${delta} tokens — ${reason}`,
  });
  return nextBal;
}

export async function adminUpdateReportStatus(
  reportId: string,
  status: ReportStatus,
  resolutionNote: string,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  await updateDoc(doc(db, 'reports', reportId), {
    status,
    resolutionNote,
    assignedAdminId: adminUid,
    updatedAt: serverTimestamp(),
  });
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: `REPORT_${status.toUpperCase()}`,
    targetType: 'report',
    targetId: reportId,
    reason: resolutionNote || 'Status updated',
  });
}

export async function adminResolveDispute(
  dispute: DisputeItem,
  status: DisputeStatus,
  decisionNote: string,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'disputes', dispute.id), {
    status,
    decisionNote,
    resolvedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'tasks', dispute.taskId), {
    status: status === 'resolved_worker' ? 'completed' : status === 'resolved_customer' ? 'cancelled' : 'in_progress',
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: `RESOLVE_DISPUTE_${status.toUpperCase()}`,
    targetType: 'dispute',
    targetId: dispute.id,
    reason: decisionNote,
  });
}

export async function adminReviewCategorySuggestion(
  sug: CategorySuggestion,
  approved: boolean,
  adminNote: string,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'category_suggestions', sug.id), {
    status: approved ? 'approved' : 'rejected',
    adminNote,
  });
  if (approved) {
    const slug = sug.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `cat-${Date.now()}`;
    batch.set(doc(db, 'categories', slug), {
      slug,
      nameEn: sug.name,
      nameBn: sug.name,
      description: sug.reason || 'Approved student category',
      icon: 'Layers',
      active: true,
      sortOrder: 99,
      createdAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: approved ? 'APPROVE_CATEGORY_SUGGESTION' : 'REJECT_CATEGORY_SUGGESTION',
    targetType: 'category_suggestion',
    targetId: sug.id,
    reason: adminNote || sug.name,
  });
}

export async function adminSaveSettings(
  next: PlatformSettings,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  const safeWelcome = Math.min(5, Math.max(0, Math.round(Number(next.welcomeTokens ?? 5))));
  const safeAnnouncement = (next.announcementText || '').trim().slice(0, 200);
  await setDoc(doc(db, 'platform_settings', 'global'), {
    ...next,
    welcomeTokens: safeWelcome,
    announcementText: safeAnnouncement,
    announcementActive: Boolean(next.announcementActive && safeAnnouncement),
    updatedAt: serverTimestamp(),
  });
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: 'UPDATE_PLATFORM_SETTINGS',
    targetType: 'settings',
    targetId: 'global',
    reason: `Min budget ৳${next.minBudget}, welcome ${safeWelcome}, post fee ${next.postingFeePercent}%, apply fee ${next.applicationFeePercent}%`,
  });
}

export async function adminAddRole(
  uid: string,
  email: string,
  displayName: string,
  adminRole: AdminRole,
  adminUid: string,
  adminEmail: string,
): Promise<void> {
  await setDoc(doc(db, 'admins', uid), {
    uid,
    email,
    displayName,
    adminRole,
    permissions: adminRole === 'super_admin' ? ['*'] : [adminRole],
    active: true,
    createdAt: serverTimestamp(),
  });
  await writeAdminAuditLog({
    adminUid,
    adminEmail,
    action: 'ASSIGN_ADMIN_ROLE',
    targetType: 'admin',
    targetId: uid,
    reason: `Assigned ${adminRole} to ${email}`,
  });
}

// ---- Live Delivery Location Tracking ----
export async function upsertDeliveryTrackingInit(task: TaskItem, initialCoords?: { lat: number; lng: number; accuracy?: number }): Promise<void> {
  const ref = doc(db, 'delivery_tracking', task.id);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        taskId: task.id,
        taskTitle: task.title.slice(0, 140),
        customerId: task.customerId,
        customerName: task.customerName.slice(0, 100),
        workerId: task.assignedWorkerId,
        workerName: task.assignedWorkerName.slice(0, 100),
        status: 'preparing',
        isSharing: Boolean(initialCoords),
        lat: initialCoords?.lat ?? SEU_CAMPUS_CENTER.lat,
        lng: initialCoords?.lng ?? SEU_CAMPUS_CENTER.lng,
        accuracy: Math.min(50000, Math.max(0, Math.round(initialCoords?.accuracy ?? 25))),
        dropoffLabel: (task.location || 'SEU Campus').slice(0, 140),
        note: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `delivery_tracking/${task.id}`);
  }
}

export async function updateDeliveryLocation(
  taskId: string,
  payload: { lat: number; lng: number; accuracy?: number; isSharing: boolean; status?: DeliveryStatus; note?: string },
): Promise<void> {
  try {
    const clampedLat = Math.max(-90, Math.min(90, payload.lat));
    const clampedLng = Math.max(-180, Math.min(180, payload.lng));
    const clampedAcc = Math.min(50000, Math.max(0, Math.round(payload.accuracy ?? 0)));
    await updateDoc(doc(db, 'delivery_tracking', taskId), {
      lat: clampedLat,
      lng: clampedLng,
      accuracy: clampedAcc,
      isSharing: payload.isSharing,
      ...(payload.status ? { status: payload.status } : {}),
      ...(payload.note !== undefined ? { note: payload.note.trim().slice(0, 240) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `delivery_tracking/${taskId}`);
  }
}

export async function updateDeliveryStatus(taskId: string, status: DeliveryStatus, note?: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'delivery_tracking', taskId), {
      status,
      ...(note !== undefined ? { note: note.trim().slice(0, 240) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `delivery_tracking/${taskId}`);
  }
}

export async function updateDeliveryDropoff(
  taskId: string,
  dropoffLat: number,
  dropoffLng: number,
  dropoffLabel?: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'delivery_tracking', taskId), {
      dropoffLat: Math.max(-90, Math.min(90, dropoffLat)),
      dropoffLng: Math.max(-180, Math.min(180, dropoffLng)),
      dropoffLabel: (dropoffLabel || 'Pinned drop-off').trim().slice(0, 140),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `delivery_tracking/${taskId}`);
  }
}

export async function checkUsernameAvailable(rawHandle: string, currentUid?: string): Promise<boolean> {
  const handle = normalizeUsername(rawHandle);
  if (!isValidUsernameHandle(handle)) return false;
  const snap = await getDoc(doc(db, 'usernames', handle));
  if (!snap.exists()) return true;
  return Boolean(currentUid && snap.data()?.uid === currentUid);
}

export async function saveUserProfileWithIdentity(payload: {
  uid: string;
  previousUsername?: string;
  fullName: string;
  username: string;
  hideRealName: boolean;
  photoURL: string;
  department: string;
  semester: string;
  bio: string;
  skills: string[];
  experience: string;
  phone: string;
}): Promise<{ publicDisplayName: string; username: string; hideRealName: boolean }> {
  const safeFullName = payload.fullName.trim().slice(0, 100);
  if (!safeFullName) {
    throw new Error('Please enter your real name.');
  }

  const prevHandle = normalizeUsername(payload.previousUsername || '');
  const requestedHandle = payload.username.trim() ? normalizeUsername(payload.username) : '';

  if (prevHandle && requestedHandle !== prevHandle) {
    throw new Error('Your username is permanent and cannot be changed.');
  }

  const nextHandle = prevHandle || requestedHandle;

  if (nextHandle && !isValidUsernameHandle(nextHandle)) {
    throw new Error('Username must be 3–30 characters using lowercase letters, numbers, or underscores.');
  }
  if (payload.hideRealName && !nextHandle) {
    throw new Error('Set a username before hiding your real name.');
  }

  const publicDisplayName = (payload.hideRealName && nextHandle ? `@${nextHandle}` : safeFullName).slice(0, 100);
  const now = serverTimestamp();

  // Check username reservation outside batch for fast, friendly error message (only on first-time claim)
  if (nextHandle && !prevHandle) {
    const resSnap = await getDoc(doc(db, 'usernames', nextHandle));
    if (resSnap.exists() && resSnap.data()?.uid !== payload.uid) {
      throw new Error(`Username @${nextHandle} is already taken. Try another one.`);
    }
  }

  try {
    const batch = writeBatch(db);

    if (nextHandle && !prevHandle) {
      batch.set(doc(db, 'usernames', nextHandle), {
        uid: payload.uid,
        updatedAt: now,
      });
    }

    batch.update(doc(db, 'users', payload.uid), {
      displayName: publicDisplayName,
      username: nextHandle,
      hideRealName: Boolean(payload.hideRealName && nextHandle),
      photoURL: payload.photoURL,
      department: payload.department.trim().slice(0, 120),
      semester: payload.semester.trim().slice(0, 40),
      bio: payload.bio.trim().slice(0, 600),
      skills: payload.skills.slice(0, 20),
      experience: payload.experience.trim().slice(0, 1000),
      updatedAt: now,
    });

    batch.update(doc(db, 'users_private', payload.uid), {
      fullName: safeFullName,
      phone: payload.phone.trim().slice(0, 32),
      updatedAt: now,
    });

    await batch.commit();
    return {
      publicDisplayName,
      username: nextHandle,
      hideRealName: Boolean(payload.hideRealName && nextHandle),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${payload.uid}`);
  }
}

export async function fetchTopSolvers(maxCount = 8): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(60)));
    const list = snap.docs
      .map((d) => d.data() as UserProfile)
      .filter((u) => !u.isSuspended && (u.completedTasksCount > 0 || u.ratingCount > 0));
    list.sort((a, b) => {
      if (b.completedTasksCount !== a.completedTasksCount) {
        return b.completedTasksCount - a.completedTasksCount;
      }
      return (b.ratingAvg || 0) - (a.ratingAvg || 0);
    });
    return list.slice(0, maxCount);
  } catch {
    return [];
  }
}

export async function fetchBlockedUserIds(uid: string): Promise<string[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'blocked_users'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch {
    return [];
  }
}

export async function blockUser(uid: string, blockedUid: string, blockedName: string): Promise<void> {
  if (!uid || !blockedUid || uid === blockedUid) return;
  try {
    await setDoc(doc(db, 'users', uid, 'blocked_users', blockedUid), {
      blockedUid,
      blockedName: blockedName.trim().slice(0, 100),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/blocked_users/${blockedUid}`);
  }
}

export async function unblockUser(uid: string, blockedUid: string): Promise<void> {
  if (!uid || !blockedUid) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'blocked_users', blockedUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/blocked_users/${blockedUid}`);
  }
}

export type { ChatMessage, DeliveryTracking };
