const normalizeStartupName = (value) => String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const curatedStartupLogos = {
    "3hinnovationspvtltd": "3H Innovations.jpeg",
    "amordeveloperspvtltd": "Amor Developers (Pvt) Ltd.jpeg",
    "agentdilubydilexusinfotech": "Dilexus Infotech Private Limited.jpeg",
    "archelolabpvtltd": "Archelo Lab.png",
    "careeasehomecareservicesprivatelimited": "CareEase.jpeg",
    "cashmint": "CashMint.jpeg",
    "evrblisswholeceylonproteinbar": "Infinisha.jpg",
    "everbliss": "Infinisha.jpg",
    "infinisha": "Infinisha.jpg",
    "elexisrilankamobilityasaserviceprivatelimited": "Elexi.jpeg",
    "feynmanquantumcopilot": "Feynman Quantum.jpeg",
    "futuorapvtltd": "Futuora.jpeg",
    "gapbygenerationalpha": "Generation Alpha.jpeg",
    "highintegritycarboncreditsprojectmanagement": "Kirala-02.jpeg",
    "itselfautomationpvtltd": "Itself Automation Pvt Ltd.jpeg",
    "kirala02": "Kirala-02.jpeg",
    "maintenancemaster": "Maintenance Master.jpeg",
    "medimanlifepvtltd": "Mediman.jpeg",
    "mozzix": "Mozzix.jpeg",
    "neuralgap": "Neuralgap Co.jpeg",
    "neurobloom": "Neurobloom.jpeg",
    "nestorai": "Nestor.Ai.jpeg",
    "niyodaboutique": "Niyoda.jpeg",
    "oneceylonpvtltd": "OneCeylon.jpeg",
    "pawsomepvtltd": "Pawsome.jpeg",
    "rezerveme": "Celsius IT.jpeg",
    "rubaaitechnologiespvtltd": "Rubaai Technologies Pvt Ltd.jpeg",
    "seashoregarden": "Seashore Garden.jpeg",
    "sotercare": "SoterCare.jpeg",
    "ufill": "Ufill.jpeg",
    "wisdomlms": "WisdomLMS Pvt Ltd.jpeg",
};

export const getCuratedStartupLogo = (startupName) => {
    const fileName = curatedStartupLogos[normalizeStartupName(startupName)];
    return fileName
        ? `${import.meta.env.BASE_URL}startup-logos/${encodeURIComponent(fileName)}`
        : "";
};
