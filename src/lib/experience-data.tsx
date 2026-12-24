// Work history shown on the Experience page, with a date formatter.
import { formatDate } from "@/lib/utils";

// Dates are "YYYY-MM".
export interface Project {
  id: string;
  name: string;
  role: string;
  link?: string;
  start: string;
  end: string;
  summary: string;
  description: (React.ReactElement | string)[];
  technologies: string[];
}

export interface Company {
  id: string;
  name: string;
  start: string;
  // Left out for the current job.
  end?: string;
  linkedInLink: string;
  projects: Project[];
}

// Newest first.
export const experiences: Company[] = [
  {
    id: "infocusp",
    name: "InFocusP",
    linkedInLink: "https://www.linkedin.com/company/infocusp",
    start: "2025-08",
    projects: [],
  },
  {
    id: "la-net-team",
    name: "La Net Team Software Solution Pvt Ltd.",
    linkedInLink: "https://www.linkedin.com/company/lanetteamsurat",
    start: "2020-12",
    end: "2025-07",
    projects: [
      {
        id: "nice-actimize",
        name: "NICE Actimize",
        link: "https://www.niceactimize.com/",
        role: "Full Stack Developer",
        start: "2024-01",
        end: "2025-07",
        summary:
          "Customer scheduling, a KYC form builder and an AI chat interface, plus an npm component library shared by several internal apps.",
        description: [
          "Developing a customer schedule page using React, React Hook Form, TypeScript, RTK Query, MUI, Luxon, and Redux Toolkit, enabling efficient schedule management for users.",
          "Creating a dynamic KYC form builder with the same tech stack, allowing users to customize KYC forms and improving data collection and validation.",
          "Integrating test cases for new features using React Testing Library and msw to mock APIs for reliable testing.",
          "Created and published NPM Component Library for internal use for multiple Front-end Apps.",
          "Developing a chat interface for module-wise AI interactions with predefined suggestions to enhance user engagement.",
          "Working on a new sales front-end by replicating the original app, processing data from CSV files within specified timelines.",
          "Reviewing code for errors and identifying opportunities to optimize performance and improve software quality.",
          "Collaborating with programming teams to monitor, debug, and resolve issues post-deployment, ensuring stable software releases.",
          "Developing and releasing software updates that enhance UI/UX and add new functionalities aligned with evolving user needs.",
        ],
        technologies: [
          "React",
          "React Hook Form",
          "RTK Query",
          "TypeScript",
          "Redux Toolkit",
          "React Testing Library",
          "MSW",
          "MUI",
          "Luxon",
          "NPM",
        ],
      },
      {
        id: "agentzy",
        name: "Agentzy",
        link: "https://www.agentzy.com/",
        role: "Full Stack Developer",
        start: "2024-09",
        end: "2024-11",
        summary:
          "Product, user and brand management pages. Page load went from 3s to about 500ms.",
        description: [
          "Implement Product performance, User management, Brand management pages using Amplify GraphQL client for data fetching and React Highcharts",
          "Optimize page load from 3s to ~500ms using Zustand, React Query instead of React context.",
          "Reduce chunk size by using Next.js dynamic imports.",
          "Create GraphQL schemas and different relations between them",
        ],
        technologies: [
          "Next.js",
          "Zustand",
          "React Query",
          "React Highcharts",
          "Amplify",
          "Lambda",
          "DynamoDB",
          "AppSync",
          "S3",
          "SQS",
        ],
      },
      {
        id: "makemyvity",
        name: "MakeMyVity",
        link: "https://makemyvity.com",
        role: "Full Stack Developer",
        start: "2023-06",
        end: "2024-01",
        summary:
          "An event poster maker on the Canvas API, photo albums for parents, a blog and attendance reports.",
        description: [
          "Developed a web application using React and JavaScript Canvas API to enable users to create event posters dynamically based on input values from a form and various theme options.",
          "Revamped the entire user interface of the web app according to new designs provided in Figma, utilizing Material-UI for seamless integration and improved user experience.",
          "Implemented a photo module allowing parents to upload and manage their child's photos, create albums, add comments, and engage with content through likes.",
          "Created a dynamic blog application using Next.js for the frontend, Node.js for the backend, and Firestore for database management, enabling real-time content updates and efficient data handling.",
          `Designed and implemented a page and corresponding APIs for an attendance module, facilitating the generation of comprehensive attendance reports based on teacher-led classes and specified timeframes.`,
          `Collaborated with team members on developing a Canva clone application, contributing to features and functionality enhancements for a versatile graphic design platform.`,
        ],
        technologies: [
          "React",
          "MUI",
          "Node.js",
          "TypeScript",
          "Next.js",
          "GCP",
        ],
      },
      {
        id: "buyfive",
        name: "BuyFive",
        role: "Full Stack Developer",
        start: "2020-12",
        end: "2023-06",
        summary:
          "The React front end, the PostgreSQL database design, and AWS infrastructure managed with Terraform.",
        description: [
          `Developed the front-end of the project using React and Redux and integrated it with the backend to create a seamless user experience.`,
          "Worked with the back-end developer to design and implement the project's database structure using PostgreSQL and SQL Alchemy, ensuring data integrity and efficient querying.",
          "Assisted the back-end developer in building the RESTful API using FastAPI, optimizing for speed and security.",
          `Managed AWS resources, including S3, RDS, Route53, VPC, Lambda etc. using terraform and AWS management console to support the project's infrastructure needs.`,
          `Developed scripts using python pandas to analyze user’s data according to client’s need.`,
        ],
        technologies: [
          "React",
          "Redux",
          "TypeScript",
          "Python",
          "PostgreSQL",
          "AWS",
        ],
      },
    ],
  },
];

// "2024-01" and "2025-07" become "Jan 2024 – Jul 2025".
export const formatPeriod = (start: string, end?: string) => {
  const format = (date: string) =>
    formatDate(`${date}-01`, { month: "short", year: "numeric" });
  return `${format(start)} – ${end ? format(end) : "Present"}`;
};
