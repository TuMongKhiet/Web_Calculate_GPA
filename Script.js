// ===================== CẤU HÌNH BACKEND =====================
// Địa chỉ backend Flask của bạn.
// Khi chạy trên máy: http://127.0.0.1:4000
// Khi deploy lên host (Render, Railway, ...): đổi sang URL tương ứng.
const API_BASE = "http://127.0.0.1:4000";

// Token & username lưu trong localStorage để đăng nhập lại cho tiện
let authToken = localStorage.getItem("gpa_token") || null;
let currentUser = localStorage.getItem("gpa_username") || null;

// Gọi API kèm token (nếu có)
async function apiRequest(path, options = {}) {
  const headers = options.headers || {};
  headers["Content-Type"] = "application/json";
  if (authToken) {
    headers["Authorization"] = "Bearer " + authToken;
  }
  const response = await fetch(API_BASE + path, {
    ...options,
    headers
  });

  const data = await response
    .json()
    .catch(() => ({ message: "Không đọc được JSON từ server" }));

  if (!response.ok) {
    throw new Error(data.message || "Lỗi kết nối server");
  }

  return data;
}

// ===================== BẢNG QUY ĐỔI & HÀM CHUNG =====================

// Bảng quy đổi: ngưỡng điểm tối thiểu cho từng bậc
const scaleTable = [
  { min: 9.5, four: 4.0, letter: "A+" },
  { min: 8.5, four: 4.0, letter: "A" },
  { min: 8.0, four: 3.5, letter: "B+" },
  { min: 7.0, four: 3.0, letter: "B" },
  { min: 6.5, four: 2.5, letter: "C+" },
  { min: 5.5, four: 2.0, letter: "C" },
  { min: 5.0, four: 1.5, letter: "D+" },
  { min: 4.0, four: 1.0, letter: "D" },
  { min: 0.0, four: 0.0, letter: "F" }
];

// Quy đổi điểm 10 -> 4
function convertScore(score10) {
  if (isNaN(score10) || score10 < 0 || score10 > 10) return null;
  for (const row of scaleTable) {
    if (score10 >= row.min) {
      return { four: row.four, letter: row.letter };
    }
  }
  return null;
}

// Xếp loại theo GPA
function getClassification(gpa) {
  if (gpa >= 3.6) return { label: "Xuất sắc", badgeClass: "badge-success" };
  if (gpa >= 3.2) return { label: "Giỏi", badgeClass: "badge-primary" };
  if (gpa >= 2.5) return { label: "Khá", badgeClass: "badge" };
  if (gpa >= 2.0) return { label: "Trung bình", badgeClass: "badge-warning" };
  if (gpa >= 1.0) return { label: "Yếu", badgeClass: "badge-danger" };
  if (gpa >= 0.0) return { label: "Kém", badgeClass: "badge-danger" };
  return null;
}

/* ===================== PHẦN QUY ĐỔI ĐIỂM LẺ ===================== */
const btnConvert = document.getElementById("btn-convert");
const btnClearSingle = document.getElementById("btn-clear-single");
const singleResult = document.getElementById("single-result");
const score10Input = document.getElementById("score10");

btnConvert.addEventListener("click", () => {
  const value = parseFloat(score10Input.value);
  const result = convertScore(value);
  if (!result) {
    singleResult.style.display = "block";
    singleResult.innerHTML =
      "<span style='color:#b91c1c;'>Vui lòng nhập điểm hợp lệ từ 0.0 đến 10.0.</span>";
    return;
  }
  singleResult.style.display = "block";
  singleResult.innerHTML =
    "<strong>Kết quả quy đổi:</strong><br>" +
    "Điểm hệ 10: <strong>" + value.toFixed(1) + "</strong><br>" +
    "Điểm hệ 4: <strong>" + result.four.toFixed(1) + "</strong><br>" +
    "Hệ chữ: <strong>" + result.letter + "</strong>";
});

btnClearSingle.addEventListener("click", () => {
  score10Input.value = "";
  singleResult.style.display = "none";
});

/* ===================== PHẦN GPA & MÔN HỌC ===================== */
const tbody = document.getElementById("gpa-tbody");
const btnAddRow = document.getElementById("btn-add-row");
const btnCalcGpa = document.getElementById("btn-calc-gpa");
const btnClearAll = document.getElementById("btn-clear-all");
const btnAnalyzeGoal = document.getElementById("btn-analyze-goal");
const selectTargetClass = document.getElementById("target-class");
const goalAdvice = document.getElementById("goal-advice");
const gpaResult = document.getElementById("gpa-result");
const gpaClassification = document.getElementById("gpa-classification");
const btnSaveCourses = document.getElementById("btn-save-courses");

// Tạo một dòng nhập môn học (có thể điền sẵn từ dữ liệu)
function createRow(course) {
  const tr = document.createElement("tr");

  // Tên môn
  const tdName = document.createElement("td");
  const inputName = document.createElement("input");
  inputName.type = "text";
  inputName.placeholder = "Tên môn (tuỳ chọn)";
  if (course && course.name) inputName.value = course.name;
  tdName.appendChild(inputName);

  // Điểm hệ 10
  const tdScore10 = document.createElement("td");
  const inputScore10 = document.createElement("input");
  inputScore10.type = "number";
  inputScore10.step = "0.1";
  inputScore10.min = "0";
  inputScore10.max = "10";
  inputScore10.placeholder = "VD: 7.5";
  if (course && typeof course.score10 === "number") {
    inputScore10.value = course.score10;
  }
  tdScore10.appendChild(inputScore10);

  // Tín chỉ
  const tdCredits = document.createElement("td");
  const inputCredits = document.createElement("input");
  inputCredits.type = "number";
  inputCredits.step = "0.5";
  inputCredits.min = "0";
  inputCredits.placeholder = "VD: 3";
  if (course && typeof course.credits === "number") {
    inputCredits.value = course.credits;
  }
  tdCredits.appendChild(inputCredits);

  // Điểm hệ 4 (read-only)
  const tdScore4 = document.createElement("td");
  const inputScore4 = document.createElement("input");
  inputScore4.type = "number";
  inputScore4.step = "0.1";
  inputScore4.readOnly = true;
  inputScore4.placeholder = "-";
  tdScore4.appendChild(inputScore4);

  // Chữ (read-only)
  const tdLetter = document.createElement("td");
  const inputLetter = document.createElement("input");
  inputLetter.type = "text";
  inputLetter.readOnly = true;
  inputLetter.placeholder = "-";
  tdLetter.appendChild(inputLetter);

  // Trạng thái
  const tdStatus = document.createElement("td");
  const selectStatus = document.createElement("select");
  const statusOptions = ["Đã học", "Trượt", "Hoàn thành", "Cần cải thiện"];
  statusOptions.forEach(text => {
    const opt = document.createElement("option");
    opt.value = text;
    opt.textContent = text;
    selectStatus.appendChild(opt);
  });
  if (course && course.status && statusOptions.includes(course.status)) {
    selectStatus.value = course.status;
  }
  tdStatus.appendChild(selectStatus);

  // Nút xoá
  const tdDelete = document.createElement("td");
  const btnDelete = document.createElement("button");
  btnDelete.textContent = "X";
  btnDelete.className = "btn-secondary";
  btnDelete.style.padding = "4px 10px";
  btnDelete.addEventListener("click", () => {
    tr.remove();
  });
  tdDelete.appendChild(btnDelete);

  // Tự động quy đổi khi nhập điểm hệ 10
  function updateConvertedScore() {
    const v = parseFloat(inputScore10.value);
    const result = convertScore(v);
    if (!result) {
      inputScore4.value = "";
      inputLetter.value = "";
      return;
    }
    inputScore4.value = result.four.toFixed(1);
    inputLetter.value = result.letter;
  }

  inputScore10.addEventListener("input", updateConvertedScore);

  // Nếu có dữ liệu sẵn thì quy đổi luôn
  if (course && typeof course.score10 === "number") {
    const conv = convertScore(course.score10);
    if (conv) {
      inputScore4.value = conv.four.toFixed(1);
      inputLetter.value = conv.letter;
    }
  }

  tr.appendChild(tdName);
  tr.appendChild(tdScore10);
  tr.appendChild(tdCredits);
  tr.appendChild(tdScore4);
  tr.appendChild(tdLetter);
  tr.appendChild(tdStatus);
  tr.appendChild(tdDelete);

  return tr;
}

// Thêm vài dòng trống lúc đầu
function addDefaultRows() {
  for (let i = 0; i < 3; i++) {
    tbody.appendChild(createRow());
  }
}
addDefaultRows();

// Tính GPA từ bảng hiện tại, trả về cả danh sách môn
function computeGPAFromTable() {
  const rows = tbody.querySelectorAll("tr");
  let totalCredits = 0;
  let totalWeighted = 0;
  const courses = [];

  rows.forEach(row => {
    const inputs = row.querySelectorAll("input");
    const statusSelect = row.querySelector("select");
    const name = inputs[0].value.trim();
    const score10 = parseFloat(inputs[1].value);
    const credits = parseFloat(inputs[2].value);

    if (!isNaN(score10) && !isNaN(credits) && credits > 0) {
      const converted = convertScore(score10);
      if (converted) {
        // Cập nhật lại ô hệ 4 và chữ
        inputs[3].value = converted.four.toFixed(1);
        inputs[4].value = converted.letter;

        totalCredits += credits;
        totalWeighted += converted.four * credits;

        courses.push({
          name,
          score10,
          credits,
          score4: converted.four,
          letter: converted.letter,
          status: statusSelect ? statusSelect.value : ""
        });
      }
    }
  });

  const gpa = totalCredits > 0 ? totalWeighted / totalCredits : 0;
  return { totalCredits, totalWeighted, gpa, courses };
}

// Sự kiện thêm dòng
btnAddRow.addEventListener("click", () => {
  tbody.appendChild(createRow());
});

// Sự kiện tính GPA
btnCalcGpa.addEventListener("click", () => {
  const { totalCredits, gpa } = computeGPAFromTable();

  if (totalCredits === 0) {
    gpaResult.style.display = "block";
    gpaClassification.style.display = "none";
    gpaResult.innerHTML =
      "<span style='color:#b91c1c;'>Vui lòng nhập ít nhất một môn có điểm và tín chỉ hợp lệ.</span>";
    return;
  }

  gpaResult.style.display = "block";
  gpaResult.innerHTML =
    "Tổng số tín chỉ: <strong>" + totalCredits.toFixed(1) + "</strong><br>" +
    "GPA hệ 4: <strong>" + gpa.toFixed(3) + "</strong>";

  const cls = getClassification(gpa);
  if (cls) {
    gpaClassification.style.display = "block";
    gpaClassification.innerHTML =
      "Xếp loại học lực dự kiến: " +
      "<span class='badge " + cls.badgeClass + "'>" + cls.label + "</span>";
  } else {
    gpaClassification.style.display = "none";
  }
});

// Xoá toàn bộ dòng trên bảng
btnClearAll.addEventListener("click", () => {
  tbody.innerHTML = "";
  addDefaultRows();
  gpaResult.style.display = "none";
  gpaClassification.style.display = "none";
  goalAdvice.style.display = "none";
});

/* --------- Phân tích để đạt mục tiêu GPA ---------- */
btnAnalyzeGoal.addEventListener("click", () => {
  const targetGpa = parseFloat(selectTargetClass.value);
  const { totalCredits, totalWeighted, gpa, courses } = computeGPAFromTable();

  if (totalCredits === 0) {
    goalAdvice.style.display = "block";
    goalAdvice.innerHTML =
      "<span style='color:#b91c1c;'>Vui lòng nhập dữ liệu môn học trước khi phân tích.</span>";
    return;
  }

  goalAdvice.style.display = "block";

  if (gpa >= targetGpa) {
    goalAdvice.innerHTML =
      "GPA hiện tại là <strong>" + gpa.toFixed(3) +
      "</strong>, bạn đã đạt hoặc vượt mục tiêu rồi.";
    return;
  }

  // Tính số tín chỉ A cần thêm nếu các môn mới đều được A (4.0)
  const need = targetGpa * totalCredits - totalWeighted;
  const x = need / (4 - targetGpa);
  const minExtraCredits = Math.ceil(x > 0 ? x : 0);

  let html =
    "GPA hiện tại: <strong>" + gpa.toFixed(3) + "</strong><br>" +
    "Để đạt GPA ≥ <strong>" + targetGpa.toFixed(1) +
    "</strong> bằng cách học thêm các môn mới đều được A (4.0), " +
    "bạn ước tính cần thêm khoảng <strong>" + minExtraCredits +
    "</strong> tín chỉ loại A.<br><br>";

  // Gợi ý cải thiện các môn hiện có: nâng lên A
  const improvable = courses
    .filter(c => c.score4 < 4 && c.credits > 0)
    .sort((a, b) => a.score4 - b.score4); // bắt đầu từ môn điểm thấp nhất

  let currentWeighted = totalWeighted;
  let selectedCourses = [];
  let reached = false;

  for (const c of improvable) {
    const delta = (4 - c.score4) * c.credits;
    currentWeighted += delta;
    selectedCourses.push(c);
    const newGpa = currentWeighted / totalCredits;
    if (newGpa >= targetGpa) {
      html += "Hoặc bạn có thể cải thiện các môn sau lên điểm A (4.0):<br>";
      html += "<ul>";
      selectedCourses.forEach(course => {
        const label = course.name || "Môn không tên";
        html +=
          "<li>" + label +
          " (hiện tại: " + course.score4.toFixed(1) +
          " / " + course.credits + " tín chỉ)</li>";
      });
      html += "</ul>";
      html +=
        "Khi đó GPA ước tính ≈ <strong>" + newGpa.toFixed(3) +
        "</strong> (nếu các môn trên đều được nâng lên A).";
      reached = true;
      break;
    }
  }

  if (!reached) {
    html +=
      "Ngay cả khi cải thiện tất cả các môn hiện tại lên A, có thể vẫn chưa đủ để đạt mục tiêu. " +
      "Bạn sẽ cần kết hợp vừa cải thiện điểm vừa tích lũy thêm môn mới đạt A.";
  }

  goalAdvice.innerHTML = html;
});

/* ===================== TÀI KHOẢN & LƯU DỮ LIỆU (BACKEND) ===================== */

const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const btnRegister = document.getElementById("btn-register");
const btnLogin = document.getElementById("btn-login");
const btnLogout = document.getElementById("btn-logout");
const authStatus = document.getElementById("auth-status");

function updateAuthStatus(msg, isError) {
  authStatus.textContent = msg;
  authStatus.style.color = isError ? "#b91c1c" : "#4b5563";
}

// Tải danh sách môn từ server cho user hiện tại
async function loadCoursesFromServer() {
  tbody.innerHTML = "";
  if (!authToken) {
    addDefaultRows();
    return;
  }
  try {
    const data = await apiRequest("/api/courses", { method: "GET" });
    const courses = Array.isArray(data.courses) ? data.courses : [];
    if (courses.length === 0) {
      addDefaultRows();
    } else {
      courses.forEach(c => tbody.appendChild(createRow(c)));
    }
    gpaResult.style.display = "none";
    gpaClassification.style.display = "none";
    goalAdvice.style.display = "none";
  } catch (e) {
    console.error(e);
    addDefaultRows();
  }
}

// Đăng ký tài khoản (gọi backend)
btnRegister.addEventListener("click", async () => {
  const username = (usernameInput.value || "").trim();
  const password = passwordInput.value || "";

  if (!username || !password) {
    updateAuthStatus("Vui lòng nhập tên đăng nhập và mật khẩu.", true);
    return;
  }

  try {
    const data = await apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });

    authToken = data.token;
    currentUser = data.username;
    localStorage.setItem("gpa_token", authToken);
    localStorage.setItem("gpa_username", currentUser);

    updateAuthStatus("Đăng ký & đăng nhập thành công: " + currentUser, false);
    await loadCoursesFromServer();
  } catch (e) {
    updateAuthStatus(e.message, true);
  }
});

// Đăng nhập
btnLogin.addEventListener("click", async () => {
  const username = (usernameInput.value || "").trim();
  const password = passwordInput.value || "";

  if (!username || !password) {
    updateAuthStatus("Vui lòng nhập tên đăng nhập và mật khẩu.", true);
    return;
  }

  try {
    const data = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });

    authToken = data.token;
    currentUser = data.username;
    localStorage.setItem("gpa_token", authToken);
    localStorage.setItem("gpa_username", currentUser);

    updateAuthStatus("Đăng nhập thành công: " + currentUser, false);
    await loadCoursesFromServer();
  } catch (e) {
    updateAuthStatus(e.message, true);
  }
});

// Đăng xuất
btnLogout.addEventListener("click", () => {
  if (!authToken) {
    updateAuthStatus("Bạn chưa đăng nhập.", true);
    return;
  }

  authToken = null;
  currentUser = null;
  localStorage.removeItem("gpa_token");
  localStorage.removeItem("gpa_username");

  updateAuthStatus("Đã đăng xuất. Bạn vẫn có thể dùng phần tính GPA offline.", false);
  tbody.innerHTML = "";
  addDefaultRows();
  gpaResult.style.display = "none";
  gpaClassification.style.display = "none";
  goalAdvice.style.display = "none";
});

// Lưu dữ liệu môn học cho tài khoản hiện tại (lên server)
btnSaveCourses.addEventListener("click", async () => {
  if (!authToken) {
    alert("Bạn cần đăng nhập trước khi lưu dữ liệu lên server.");
    return;
  }

  const { courses } = computeGPAFromTable();

  try {
    await apiRequest("/api/courses", {
      method: "PUT",
      body: JSON.stringify({ courses })
    });

    alert(
      "Đã lưu " +
        courses.length +
        " môn học cho tài khoản " +
        (currentUser || "") +
        " lên server."
    );
  } catch (e) {
    alert("Lỗi khi lưu dữ liệu: " + e.message);
  }
});

// Khi load trang, nếu đã có token trước đó thì tự tải dữ liệu
document.addEventListener("DOMContentLoaded", () => {
  if (authToken && currentUser) {
    updateAuthStatus("Đã đăng nhập trước đó: " + currentUser, false);
    loadCoursesFromServer();
  }
});
