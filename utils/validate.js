export function isEmailValid(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function ensureStudentConstraints(input, students) {
  if (input.email) {
    const exists = students.find(s => s.email.toLowerCase() === input.email.toLowerCase());
    if (exists) throw new Error("Student email must be unique");
    if (!isEmailValid(input.email)) throw new Error("Invalid student email");
  }
  if (input.age && input.age < 16) throw new Error("Student age must be ≥ 16");
}

export function ensureCourseConstraints(input, courses) {
  if (input.code) {
    const exists = courses.find(c => c.code.toLowerCase() === input.code.toLowerCase());
    if (exists) throw new Error("Course code must be unique");
  }
  if (input.credits && (input.credits < 1 || input.credits > 6)) {
    throw new Error("Course credits must be between 1 and 6");
  }
}
