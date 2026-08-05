document.addEventListener("DOMContentLoaded", () => {
  // Navigation / Auth Status check
  const authNav = document.getElementById("auth-nav");
  const token = localStorage.getItem("token");
  const storedUser = localStorage.getItem("user");

  let currentUser = null;
  if (storedUser) {
    try {
      currentUser = JSON.parse(storedUser);
    } catch (e) {
      console.error("Error parsing user details", e);
    }
  }

  if (token && currentUser) {
    // Check if token is valid via api
    fetch("/api/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          // Update navbar with user state
          authNav.innerHTML = `
            <span style="color: #74ebd5; font-weight: 600; margin-left: 20px; font-size: 1.1rem;">Hi, ${data.user.username}!</span>
            <li><a href="post-job.html" style="color: white; text-decoration: none; margin-left: 25px; font-size: 1.1rem; font-weight: 500;">Post Job</a></li>
            <li><a href="#" id="logout-btn" style="color: white; text-decoration: none; margin-left: 25px; font-size: 1.1rem; font-weight: 500;">Logout</a></li>
          `;

          // Bind Logout
          document.getElementById("logout-btn").addEventListener("click", (e) => {
            e.preventDefault();
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.reload();
          });
        } else {
          // Token expired or invalid
          localStorage.removeItem("token");
          localStorage.removeItem("user");
        }
      })
      .catch((err) => {
        console.error("Auth verify error:", err);
      });
  }

  // Browse jobs smooth scroll
  const browsejobsbtn = document.querySelector(".browseJobs");
  const browsejobsSection = document.querySelector(".jobs");

  if (browsejobsbtn && browsejobsSection) {
    browsejobsbtn.addEventListener("click", (e) => {
      e.preventDefault();
      browsejobsSection.scrollIntoView({
        behavior: "smooth"
      });
    });
  }

  // Jobs Loading & Filtering
  const jobsContainer = document.querySelector(".jobs-container");
  const sortBtns = document.querySelectorAll(".job-id > *");
  const searchInput = document.getElementById("search-input");
  const searchBtn = document.getElementById("g-btn");

  let activeType = "all";
  let activeSearch = "";

  function formatType(type) {
    if (!type) return "";
    const lower = type.toLowerCase();
    if (lower === "fulltime") return "Full Time";
    if (lower === "parttime") return "Part Time";
    if (lower === "freelancer") return "Freelancer";
    return type;
  }

  async function fetchJobs(type = "all", search = "") {
    try {
      jobsContainer.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; font-size: 1.2rem; padding: 20px; color: #555;">Loading jobs...</p>`;
      
      const queryParams = new URLSearchParams();
      if (type !== "all") queryParams.append("type", type);
      if (search) queryParams.append("search", search);

      const response = await fetch(`/api/jobs?${queryParams.toString()}`);
      const jobs = await response.json();

      jobsContainer.innerHTML = "";

      if (jobs.length === 0) {
        jobsContainer.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; font-size: 1.2rem; padding: 40px; color: #777;">No jobs found matching your criteria.</p>`;
        return;
      }

      jobs.forEach((job) => {
        const li = document.createElement("li");
        li.setAttribute("data-item", job.type);
        li.className = "jList";
        li.innerHTML = `
          <img src="${job.logo || 'images/google.png'}" alt="${job.company} logo" onerror="this.src='images/google.png'">
          <h3>${job.title}</h3>
          <p>${job.salary || '$900-$1200/m'}</p>
          <span id="key">${formatType(job.type)}</span>
        `;
        jobsContainer.appendChild(li);
      });

    } catch (err) {
      console.error("Error loading jobs:", err);
      jobsContainer.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; font-size: 1.2rem; padding: 20px; color: #f25f5c;">Failed to load jobs. Please try refreshing.</p>`;
    }
  }

  // Bind category filters
  sortBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      sortBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      activeType = btn.getAttribute("data-target");
      fetchJobs(activeType, activeSearch);
    });
  });

  // Bind Search triggers
  if (searchBtn) {
    searchBtn.addEventListener("click", (e) => {
      e.preventDefault();
      activeSearch = searchInput.value;
      fetchJobs(activeType, activeSearch);
      
      // Auto-scroll to jobs section to see results
      if (browsejobsSection) {
        browsejobsSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        activeSearch = searchInput.value;
        fetchJobs(activeType, activeSearch);
        
        if (browsejobsSection) {
          browsejobsSection.scrollIntoView({ behavior: "smooth" });
        }
      }
    });
  }

  // Initial jobs load
  fetchJobs();
});