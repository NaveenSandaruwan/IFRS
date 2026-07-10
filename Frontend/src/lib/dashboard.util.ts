import { townLeaseStats } from "@/data/towns";


export const calculateValueToSqftStats = () => {
    const stats = townLeaseStats.map((town) => {
        const valueToSqft = town.totalValue / town.totalSqFt;
        return {
            ...town,
            valueToSqft: valueToSqft,
        };
    });
    return stats;
}

export const getColor = (value: number) => {
    if (value > 350) return "#d73027";
    if (value > 250) return "#fc8d59";
    if (value > 200) return "#fad319";
    return "#1a9850";
};
