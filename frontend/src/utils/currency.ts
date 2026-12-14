
export const formatKES = (
    value: number | string | null | undefined
): string => {
    const amount = Number(value ?? 0);

    if (!Number.isFinite(amount)) {
        return "KSh 0";
    }

    return `KSh ${amount.toLocaleString("en-KE", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
};
