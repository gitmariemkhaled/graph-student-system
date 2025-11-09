import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { requireAuth } from "./utils/auth.js";
import { isEmailValid, ensureStudentConstraints, ensureCourseConstraints } from "./utils/validate.js";

const SECRET = process.env.JWT_SECRET || "MY_SECRET_KEY";

let users = [];
let students = [
  { id: "1", name: "Mariam", email: "mariam@example.com", age: 21, major: "CS", courses: [] },
  { id: "2", name: "Jana", email: "jana@example.com", age: 19, major: "IT", courses: [] },
];
let courses = [
  { id: "1", title: "GraphQL Basics", code: "CS101", credits: 3, instructor: "Dr. Omar", students: [] },
  { id: "2", title: "Web Development", code: "WD102", credits: 4, instructor: "Eng. Sara", students: [] },
];

const genId = (list) => String(list.length + 1);

export const resolvers = {
  Query: {
    getAllStudents: (_, { filter, options }) => {
      let result = [...students];
      if (filter) {
        if (filter.major) result = result.filter(s => s.major.toLowerCase() === filter.major.toLowerCase());
        if (filter.nameContains) result = result.filter(s => s.name.toLowerCase().includes(filter.nameContains.toLowerCase()));
        if (filter.emailContains) result = result.filter(s => s.email.toLowerCase().includes(filter.emailContains.toLowerCase()));
        if (filter.minAge) result = result.filter(s => s.age >= filter.minAge);
        if (filter.maxAge) result = result.filter(s => s.age <= filter.maxAge);
      }
      if (options?.sortBy) {
        const field = options.sortBy;
        const order = options.sortOrder === "DESC" ? -1 : 1;
        result.sort((a, b) => (a[field] > b[field] ? order : -order));
      }
      const limit = Math.min(options?.limit || 10, 50);
      const offset = options?.offset || 0;
      return result.slice(offset, offset + limit);
    },

    getAllCourses: (_, { filter, options }) => {
      let result = [...courses];
      if (filter) {
        if (filter.codePrefix) result = result.filter(c => c.code.startsWith(filter.codePrefix));
        if (filter.titleContains) result = result.filter(c => c.title.toLowerCase().includes(filter.titleContains.toLowerCase()));
        if (filter.instructor) result = result.filter(c => c.instructor.toLowerCase().includes(filter.instructor.toLowerCase()));
        if (filter.minCredits) result = result.filter(c => c.credits >= filter.minCredits);
        if (filter.maxCredits) result = result.filter(c => c.credits <= filter.maxCredits);
      }
      const limit = Math.min(options?.limit || 10, 50);
      const offset = options?.offset || 0;
      return result.slice(offset, offset + limit);
    },
  },

  Mutation: {
    signup: async (_, { email, password }) => {
      if (!isEmailValid(email)) throw new Error("Invalid email");
      if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) throw new Error("Email already exists");
      if (password.length < 6) throw new Error("Password must be at least 6 chars");

      const hashed = await bcrypt.hash(password, 10);
      const user = { id: genId(users), email, password: hashed };
      users.push(user);
      const token = jwt.sign({ userId: user.id, email: user.email }, SECRET);
      return { token, user: { id: user.id, email: user.email } };
    },

    login: async (_, { email, password }) => {
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) throw new Error("User not found");
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) throw new Error("Invalid password");
      const token = jwt.sign({ userId: user.id, email: user.email }, SECRET);
      return { token, user: { id: user.id, email: user.email } };
    },

    addStudent: (_, { input }, context) => {
      requireAuth(context);
      ensureStudentConstraints(input, students);
      const student = { id: genId(students), ...input, courses: [] };
      students.push(student);
      return student;
    },

    updateStudent: (_, { id, input }, context) => {
      requireAuth(context);
      const student = students.find(s => s.id === id);
      if (!student) throw new Error("Student not found");
      if (input.email && input.email.toLowerCase() !== student.email.toLowerCase()) {
        ensureStudentConstraints({ email: input.email }, students);
      }
      Object.assign(student, input);
      return student;
    },

    deleteStudent: (_, { id }, context) => {
      requireAuth(context);
      const index = students.findIndex(s => s.id === id);
      if (index === -1) throw new Error("Student not found");
      students.splice(index, 1);
      courses.forEach(c => (c.students = c.students.filter(sid => sid !== id)));
      return true;
    },

    addCourse: (_, { input }, context) => {
      requireAuth(context);
      ensureCourseConstraints(input, courses);
      const course = { id: genId(courses), ...input, students: [] };
      courses.push(course);
      return course;
    },

    updateCourse: (_, { id, input }, context) => {
      requireAuth(context);
      const course = courses.find(c => c.id === id);
      if (!course) throw new Error("Course not found");
      if (input.code && input.code.toLowerCase() !== course.code.toLowerCase()) {
        ensureCourseConstraints({ code: input.code }, courses);
      }
      Object.assign(course, input);
      return course;
    },

    deleteCourse: (_, { id }, context) => {
      requireAuth(context);
      const index = courses.findIndex(c => c.id === id);
      if (index === -1) throw new Error("Course not found");
      courses.splice(index, 1);
      students.forEach(s => (s.courses = s.courses.filter(cid => cid !== id)));
      return true;
    },

    enrollStudent: (_, { studentId, courseId }, context) => {
      requireAuth(context);
      const student = students.find(s => s.id === studentId);
      const course = courses.find(c => c.id === courseId);
      if (!student || !course) throw new Error("Student or Course not found");
      if (!student.courses.includes(courseId)) student.courses.push(courseId);
      if (!course.students.includes(studentId)) course.students.push(studentId);
      return student;
    },

    unenrollStudent: (_, { studentId, courseId }, context) => {
      requireAuth(context);
      const student = students.find(s => s.id === studentId);
      const course = courses.find(c => c.id === courseId);
      if (!student || !course) throw new Error("Student or Course not found");
      student.courses = student.courses.filter(cid => cid !== courseId);
      course.students = course.students.filter(sid => sid !== studentId);
      return student;
    },
  },

  Student: {
    courses: (student) => student.courses.map(cid => courses.find(c => c.id === cid)),
    coursesCount: (student) => student.courses.length,
  },

  Course: {
    students: (course) => course.students.map(sid => students.find(s => s.id === sid)),
    studentsCount: (course) => course.students.length,
  },
};

export default resolvers;
