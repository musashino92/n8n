import type { NonDelegatingPolicyAction, PolicyAction } from '@n8n/api-types';
import { useToast } from '@n8n/composables/useToast';
import { useI18n, type BaseTextKey } from '@n8n/i18n';
import { computed, onMounted } from 'vue';

import { useProjectPolicyStore } from './project-policy.store';
import type { TypeAccessRow } from '../policy-access/typeAccessTable.types';
import { useTypeAccessChanges } from '../policy-access/useTypeAccessChanges';
import { isLockedByInstance, setByOf } from './typeAccessSetBy';
import { usePolicyAccess } from '../policy-access/usePolicyAccess';
import type { RestrictedTypeKind, TypeAccessSetBy } from '../type-availability-policies.constants';

type ProjectTypeAccessRow = TypeAccessRow & { setBy: TypeAccessSetBy };

// A project can only restrict more than the instance.
const PROJECT_ACTIONS: readonly PolicyAction[] = ['allow', 'deny'];

const BULK_SAVED_KEY: Record<NonDelegatingPolicyAction, Record<RestrictedTypeKind, BaseTextKey>> = {
	allow: {
		node: 'typeAvailabilityPolicies.projectPolicy.bulk.allowed.node',
		credential: 'typeAvailabilityPolicies.projectPolicy.bulk.allowed.credential',
	},
	deny: {
		node: 'typeAvailabilityPolicies.projectPolicy.bulk.restricted.node',
		credential: 'typeAvailabilityPolicies.projectPolicy.bulk.restricted.credential',
	},
};

/**
 * The access of every type of one kind in the open project, for a tab of the project page.
 * `projectName` is `undefined` while the project list loads.
 */
export function useProjectTypeAccess(
	kind: RestrictedTypeKind,
	projectName: () => string | undefined,
) {
	const i18n = useI18n();
	const toast = useToast();
	const store = useProjectPolicyStore();
	const { loadAccess, setAccessMany } = usePolicyAccess(store, [kind]);

	function showBulkSaved(access: PolicyAction, count: number) {
		if (access === 'delegate') return;
		toast.showMessage({
			type: 'success',
			title: i18n.baseText(BULK_SAVED_KEY[access][kind], {
				adjustToNumber: count,
				interpolate: {
					count: String(count),
					project:
						projectName() ?? i18n.baseText('typeAvailabilityPolicies.projectPolicy.thisProject'),
				},
			}),
		});
	}

	const { pending, isChecking, changeAccess, changeAccessMany, selection, bulkBusy, bulkChange } =
		useTypeAccessChanges(kind, {
			usage: store,
			accessVersion: () => store.typeAccess[kind]?.version,
			rows: () => types.value,
			actions: PROJECT_ACTIONS,
			// Allowed removes the rule of the project: an `allow` rule would show the type as set by
			// the project.
			save: async (names, access) =>
				await setAccessMany(kind, names, access === 'allow' ? 'inherit' : 'deny'),
			onBulkSaved: showBulkSaved,
		});

	const types = computed<ProjectTypeAccessRow[]>(() =>
		Array.from(store.typeAccess[kind]?.types.values() ?? [], (type) => {
			const pick = pending.get(type.name);
			return {
				name: type.name,
				access: pick?.access ?? type.access,
				matchedRuleId: type.matchedRuleId,
				editable: !isLockedByInstance(type),
				checking: isChecking(type.name),
				setBy: setByOf(type, pick?.access),
			};
		}),
	);

	const loading = computed(() => store.accessLoading[kind] || store.loadStates[kind] === 'loading');

	// A read that failed before the tab opened gets another try. A read that still runs does not.
	onMounted(() => {
		if (!loading.value) void loadAccess();
	});

	return { types, loading, changeAccess, changeAccessMany, selection, bulkBusy, bulkChange };
}
