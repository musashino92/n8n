import { useInstancePolicyStore } from './instance-policy.store';
import { usePolicyAdminAccess } from '../composables/usePolicyAdminAccess';
import { usePolicyAccess } from '../policy-access/usePolicyAccess';
import type { RestrictedTypeKind } from '../type-availability-policies.constants';

export function useInstancePolicy() {
	const store = useInstancePolicyStore();
	const { manageableKinds, canManageProjectPolicies } = usePolicyAdminAccess();
	const { load, loadAccess, setAccess, setAccessMany } = usePolicyAccess(store, manageableKinds);

	/** Reads the usage counts of each manageable kind that has none yet, for an access dialog. */
	async function loadMissingUsage(): Promise<void> {
		await store.loadMissingUsage(manageableKinds.value);
	}

	/** Reads the project lists of one kind. Without both scopes the server refuses, so it reads none. */
	async function loadProjectPolicies(kind: RestrictedTypeKind): Promise<void> {
		if (canManageProjectPolicies.value) await store.loadProjectPolicies(kind);
	}

	return {
		policies: store.policies,
		loadStates: store.loadStates,
		notEditable: store.notEditable,
		typeAccess: store.typeAccess,
		accessLoading: store.accessLoading,
		load,
		loadAccess,
		loadUsage: store.loadUsage,
		loadMissingUsage,
		usageOf: store.usageOf,
		canManageProjectPolicies,
		loadProjectPolicies,
		restrictedByOf: store.restrictedByOf,
		projectOf: store.projectOf,
		projectCountOf: store.projectCountOf,
		setAccess,
		setAccessMany,
	};
}
