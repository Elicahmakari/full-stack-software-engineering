
interface CohortMember {
    name: string;
    location: string;
    goals: string[];
    githubUrl?: string;
}

const member: CohortMember = {
    name: "Elicah Makari",
    location: "Kenya",
    goals: [
        "Become a professional full-stack software engineer",
        "Learn JavaScript and TypeScript",
        "Build real-world applications",
        "Collaborate with other developers",
        "Contribute to open-source projects"
    ],
    githubUrl: "https://github.com/Elicahmakari"
};

function introduce(member: CohortMember): string {
    return `Hello, my name is ${member.name}, I am from ${member.location}, and my goals are ${member.goals.join(", ")}. My GitHub profile is ${member.githubUrl}.`;
}

console.log(introduce(member));

