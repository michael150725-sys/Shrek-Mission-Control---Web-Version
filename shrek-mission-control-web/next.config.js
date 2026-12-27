module.exports = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/iran", destination: "/military", permanent: false },
      { source: "/social", destination: "/studio", permanent: false },
    ];
  },
};
