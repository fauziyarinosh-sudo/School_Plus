// Configuration for eSchoolPlus environment
module.exports = {
  credentials: {
    username: process.env.APP_USERNAME || 'admin@gmail.com',
    password: process.env.APP_PASSWORD || 'Admin@123',
  },
  baseUrl: 'https://lemer.plusstaging.in',
  loginUrl: 'https://lemer.plusstaging.in/home/system-admin',
  modules: {
    student: {
      admissionRegister: {
        title: 'Admission Register',
        route: '',
      },
      presentDetails: {
        title: 'Present Details',
        route: '',
      },
      utility: {
        title: 'Utility',
        subModules: {
          setStudentDetails: {
            title: 'Set Student Details',
            route: '',
          },
        },
        route: '',
      },
    },
  },
};

