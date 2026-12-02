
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
    "Learn TypeScript",
    "Become a full-stack developer",
    "Build real-world applications"
  ],
  githubUrl: "https://github.com/Elicahmakari"
};

function introduce(member: CohortMember): string {
  return `Hello, my name is ${member.name}, from ${member.location}. My goals are to ${member.goals.join(", ")}.`;
}

console.log(introduce(member));
