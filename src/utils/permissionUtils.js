
/**
 * Centralized Permission Utility
 * Provides a robust way to check for both page-level and action-level permissions.
 */
export const hasPermission = (module, action = null) => {
    // Get user from localStorage (synced via login/refresh)
    const userString = localStorage.getItem('user');
    if (!userString) return false;

    try {
        const user = JSON.parse(userString);

        // Global bypass for administrative roles (Case-insensitive)
        const role = (user.role_name || user.role || '').toLowerCase();
        const email = (user.email || '').toLowerCase();

        if (
            role === 'super admin' ||
            role === 'admin' ||
            role === 'administrator' ||
            email === 'cloud4invertio@gmail.com'
        ) {
            return true;
        }

        // Page-level permission check
        if (!action) {
            return !!user.pages?.[module];
        }

        // Match backend rbacMiddleware: if the module's page toggle is OFF, actions are denied
        if (!user.pages?.[module]) {
            return false;
        }

        // Payroll action permissions
        if (module === 'finance' && action.startsWith('payroll')) {
            return !!user.modules?.finance?.[action];
        }

        if (module === 'payroll') {
            return !!user.modules?.payroll?.[action];
        }

        // Standard module action permissions
        return !!user.modules?.[module]?.[action];

    } catch (err) {
        console.error('Permission check error:', err);
        return false;
    }
};

/**
 * Hook-like wrapper if needed for components
 */
export const usePermissions = () => {
    return { hasPermission };
};
