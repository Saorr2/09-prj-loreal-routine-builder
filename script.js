/* Get references to DOM elements */
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const selectedProductsList = document.getElementById("selectedProductsList");
const generateRoutineButton = document.getElementById("generateRoutine");
const clearSelectedButton = document.getElementById("clearSelected");
const chatForm = document.getElementById("chatForm");
const chatWindow = document.getElementById("chatWindow");

/* Get references to modal elements for product descriptions */
const descriptionModal = document.getElementById("descriptionModal");
const modalTitle = document.getElementById("modalTitle");
const modalBrand = document.querySelector(".modal-brand");
const modalCategory = document.querySelector(".modal-category");
const modalDescription = document.getElementById("modalDescription");
const modalClose = document.querySelector(".modal-close");
const modalBackdrop = document.querySelector(".modal-backdrop");

let allProducts = [];
let currentProducts = [];
const selectedProducts = new Map();
const SELECTED_PRODUCTS_STORAGE_KEY = "selectedProductIds";

/* Conversation history for follow-up questions */
let conversationHistory = [];

/* Beauty-related keywords used to keep follow-up questions on-topic */
const beautyTopicKeywords = [
  "routine",
  "product",
  "products",
  "skin",
  "skincare",
  "hair",
  "haircare",
  "makeup",
  "fragrance",
  "grooming",
  "cleanser",
  "moisturizer",
  "serum",
  "sunscreen",
  "spf",
  "shampoo",
  "conditioner",
  "styling",
  "foundation",
  "concealer",
  "mascara",
  "lip",
  "perfume",
  "cologne",
  "acne",
  "hydration",
  "sensitive",
  "oily",
  "dry",
  "combination",
  "exfoliat",
  "night",
  "morning",
];

/* Keep questions focused on beauty/routine topics */
function isBeautyRelatedQuestion(question) {
  const normalizedQuestion = question.toLowerCase();

  return beautyTopicKeywords.some((keyword) =>
    normalizedQuestion.includes(keyword),
  );
}

/* Helper function to display a message in the chat window */
function displayChatMessage(role, content) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `chat-message ${role}`;

  /* Create the message structure with speaker label */
  const speakerLabel = role === "user" ? "You" : "Beauty Advisor";
  const speakerClass = role === "user" ? "user-label" : "advisor-label";

  messageDiv.innerHTML = `
    <div class="chat-message-header">
      <span class="chat-speaker ${speakerClass}">${speakerLabel}</span>
    </div>
    <div class="chat-message-content">${content.replace(/\n/g, "<br>")}</div>
  `;

  chatWindow.appendChild(messageDiv);
  /* Scroll to the bottom of the chat window */
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

/* Helper function to display a thinking indicator */
function displayThinkingIndicator() {
  const thinkingDiv = document.createElement("div");
  thinkingDiv.className = "chat-thinking";
  thinkingDiv.innerHTML = `
    <div class="thinking-animation">
      <span></span><span></span><span></span>
    </div>
  `;
  chatWindow.appendChild(thinkingDiv);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return thinkingDiv;
}

/* Function to open the product description modal */
function openProductModal(product) {
  modalTitle.textContent = product.name;
  modalBrand.textContent = product.brand;
  modalCategory.textContent = product.category;
  modalDescription.textContent = product.description;

  descriptionModal.classList.add("is-open");
  descriptionModal.setAttribute("aria-hidden", "false");

  /* Prevent body scroll when modal is open */
  document.body.style.overflow = "hidden";
}

/* Function to close the product description modal */
function closeProductModal() {
  descriptionModal.classList.remove("is-open");
  descriptionModal.setAttribute("aria-hidden", "true");

  /* Re-enable body scroll */
  document.body.style.overflow = "auto";
}

function showInitialProductsPlaceholder() {
  productsContainer.innerHTML = `
    <div class="placeholder-message">
      Select a category to view products
    </div>
  `;
}

/* Show initial placeholder until user selects a category */
showInitialProductsPlaceholder();

/* Load product data from JSON file */
async function loadProducts() {
  const response = await fetch("products.json");
  const data = await response.json();
  return data.products;
}

function saveSelectedProducts() {
  const selectedProductIds = Array.from(selectedProducts.keys());

  localStorage.setItem(
    SELECTED_PRODUCTS_STORAGE_KEY,
    JSON.stringify(selectedProductIds),
  );
}

function restoreSelectedProducts() {
  const savedSelectedProducts = localStorage.getItem(
    SELECTED_PRODUCTS_STORAGE_KEY,
  );

  if (!savedSelectedProducts) {
    return;
  }

  try {
    const selectedProductIds = JSON.parse(savedSelectedProducts);

    if (!Array.isArray(selectedProductIds)) {
      return;
    }

    selectedProductIds.forEach((productId) => {
      const product = allProducts.find((item) => item.id === productId);

      if (product) {
        selectedProducts.set(product.id, product);
      }
    });
  } catch (error) {
    console.error("Error restoring selected products:", error);
  }
}

function refreshVisibleProductCards() {
  if (categoryFilter.value) {
    renderProducts(currentProducts);
    return;
  }

  showInitialProductsPlaceholder();
}

function renderSelectedProducts() {
  if (selectedProducts.size === 0) {
    selectedProductsList.innerHTML = `
      <div class="empty-panel-message">
        Select products from the catalog to build your routine here.
      </div>
    `;
    generateRoutineButton.disabled = true;
    generateRoutineButton.setAttribute("aria-disabled", "true");
    clearSelectedButton.disabled = true;
    clearSelectedButton.setAttribute("aria-disabled", "true");
    return;
  }

  const selectedItems = Array.from(selectedProducts.values());

  selectedProductsList.innerHTML = selectedItems
    .map(
      (product) => `
        <article class="selected-pill">
          <div class="selected-pill-copy">
            <strong>${product.name}</strong>
            <span>${product.brand} · ${product.category}</span>
          </div>
          <button
            type="button"
            class="remove-product-btn"
            data-remove-product="${product.id}"
            aria-label="Remove ${product.name}"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </article>
      `,
    )
    .join("");

  generateRoutineButton.disabled = false;
  generateRoutineButton.removeAttribute("aria-disabled");
  clearSelectedButton.disabled = false;
  clearSelectedButton.removeAttribute("aria-disabled");
}

function toggleProductSelection(productId) {
  const selectedProduct = selectedProducts.get(productId);

  if (selectedProduct) {
    selectedProducts.delete(productId);
  } else {
    const product = allProducts.find((item) => item.id === productId);

    if (!product) {
      return;
    }

    selectedProducts.set(productId, product);
  }

  saveSelectedProducts();
  refreshVisibleProductCards();
  renderSelectedProducts();
}

function renderProducts(products) {
  currentProducts = products;

  if (products.length === 0) {
    productsContainer.innerHTML = `
      <div class="placeholder-message">
        No products match this category yet. Try another filter to continue exploring.
      </div>
    `;
    return;
  }

  productsContainer.innerHTML = products
    .map(
      (product) => `
    <div class="product-card-wrapper">
      <button type="button" class="product-card ${
        selectedProducts.has(product.id) ? "is-selected" : ""
      }" data-product-id="${product.id}" aria-pressed="${selectedProducts.has(
        product.id,
      )}">
        <img src="${product.image}" alt="${product.name}">
        <div class="product-info">
          <div class="product-meta">
            <span class="product-chip">${product.category}</span>
          </div>
          <h3>${product.name}</h3>
          <p class="brand">${product.brand}</p>
        </div>
      </button>
      <button type="button" class="learn-more-btn" data-learn-more="${product.id}" aria-label="View product details for ${product.name}" title="View details">
        <i class="fa-solid fa-info-circle" aria-hidden="true"></i>
      </button>
    </div>
  `,
    )
    .join("");
}

/* Filter and display products when category changes */
categoryFilter.addEventListener("change", async (e) => {
  if (allProducts.length === 0) {
    allProducts = await loadProducts();
  }

  const selectedCategory = e.target.value;

  /* filter() creates a new array containing only products 
     where the category matches what the user selected */
  const filteredProducts = allProducts.filter(
    (product) => product.category === selectedCategory,
  );

  renderProducts(filteredProducts);
});

productsContainer.addEventListener("click", (event) => {
  /* Check if the info icon button was clicked */
  const learnMoreBtn = event.target.closest(".learn-more-btn");
  if (learnMoreBtn) {
    const productId = Number(learnMoreBtn.dataset.learnMore);
    const product = allProducts.find((item) => item.id === productId);
    if (product) {
      openProductModal(product);
    }
    return;
  }

  /* Check if the product card itself was clicked (for selection) */
  const productCard = event.target.closest(".product-card");
  if (!productCard) {
    return;
  }

  const productId = Number(productCard.dataset.productId);
  toggleProductSelection(productId);
});

selectedProductsList.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-product]");

  if (!removeButton) {
    return;
  }

  const productId = Number(removeButton.dataset.removeProduct);

  if (selectedProducts.has(productId)) {
    selectedProducts.delete(productId);
    saveSelectedProducts();
    refreshVisibleProductCards();
    renderSelectedProducts();
  }
});

clearSelectedButton.addEventListener("click", () => {
  if (selectedProducts.size === 0) {
    return;
  }

  selectedProducts.clear();
  saveSelectedProducts();
  refreshVisibleProductCards();
  renderSelectedProducts();
});

/* Modal event listeners for opening and closing product descriptions */
modalClose.addEventListener("click", closeProductModal);

modalBackdrop.addEventListener("click", closeProductModal);

/* Close modal when Escape key is pressed */
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    descriptionModal.classList.contains("is-open")
  ) {
    closeProductModal();
  }
});

/* Function to generate a personalized routine using OpenAI */
async function generatePersonalizedRoutine() {
  /* Get the selected products as an array */
  const selectedProductsArray = Array.from(selectedProducts.values());

  if (selectedProductsArray.length === 0) {
    chatWindow.innerHTML = "";
    displayChatMessage(
      "assistant",
      "Please select at least one product to generate a routine.",
    );
    return;
  }

  /* Clear chat window and show loading message */
  chatWindow.innerHTML = "";
  const thinkingDiv = document.createElement("div");
  thinkingDiv.className = "chat-thinking";
  thinkingDiv.innerHTML = `
    <span style="font-weight: 700; color: var(--loreal-red); text-transform: uppercase; font-size: 0.9rem; letter-spacing: 0.5px;">Beauty Advisor</span>
    <div class="thinking-animation">
      <span></span><span></span><span></span>
    </div>
  `;
  chatWindow.appendChild(thinkingDiv);

  try {
    /* Build a message with selected product details */
    const productDetails = selectedProductsArray
      .map(
        (product) => `
      - ${product.name} by ${product.brand}
        Category: ${product.category}
        Description: ${product.description}
      `,
      )
      .join("\n");

    const userMessage = `Based on these L'Oréal products:
${productDetails}

Please create a personalized daily beauty routine. Include:
1. The order in which to use these products
2. How often to use each product (morning/evening/both)
3. Any tips for best results
4. How these products work together to benefit the skin or hair`;

    /* Get the API key from the secrets.js file or environment */
    const apiKey =
      typeof OPENAI_API_KEY !== "undefined" ? OPENAI_API_KEY : null;

    if (!apiKey) {
      chatWindow.innerHTML = "";
      displayChatMessage(
        "assistant",
        'Setup Required: Please add your OpenAI API key to the secrets.js file. Create a secrets.js file in the project root with: const OPENAI_API_KEY = "your-api-key-here";',
      );
      return;
    }

    /* Send request to OpenAI API */
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: userMessage,
          },
        ],
      }),
    });

    /* Check if the response was successful */
    if (!response.ok) {
      const errorData = await response.json();
      chatWindow.innerHTML = "";
      displayChatMessage(
        "assistant",
        `Error: ${errorData.error?.message || "Failed to generate routine. Please check your API key."}`,
      );
      return;
    }

    /* Parse the response and extract the routine */
    const data = await response.json();
    const routine = data.choices[0].message.content;

    /* Initialize conversation history with system context and the initial routine */
    conversationHistory = [
      {
        role: "system",
        content: `You are a knowledgeable L'Oréal beauty advisor specializing in personalized skincare, haircare, makeup, fragrance, and grooming routines.
      You have created a personalized routine for the user based on their selected products.
      Only answer questions that are related to the generated routine or beauty topics such as skincare, haircare, makeup, fragrance, and grooming.
      If a question is unrelated to those topics, politely decline and ask the user to keep questions focused on beauty and their routine.
      Use the full conversation history to keep responses context-aware and relevant.
      Always provide clear, professional, and helpful advice.`,
      },
      {
        role: "user",
        content: userMessage,
      },
      {
        role: "assistant",
        content: routine,
      },
    ];

    /* Clear the chat window and display the generated routine */
    chatWindow.innerHTML = "";
    displayChatMessage("assistant", routine);
  } catch (error) {
    chatWindow.innerHTML = "";
    displayChatMessage("assistant", `Error: ${error.message}`);
    console.error("Error generating routine:", error);
  }
}

generateRoutineButton.disabled = true;
generateRoutineButton.setAttribute("aria-disabled", "true");
clearSelectedButton.disabled = true;
clearSelectedButton.setAttribute("aria-disabled", "true");

/* Restore saved selections on page load */
async function initializeSelectedProducts() {
  allProducts = await loadProducts();
  restoreSelectedProducts();
  renderSelectedProducts();
}

initializeSelectedProducts();

/* Generate Routine button click handler */
generateRoutineButton.addEventListener("click", generatePersonalizedRoutine);

/* Chat form submission handler for follow-up questions */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  /* Get the input field and user's question */
  const chatInput = chatForm.querySelector("input[type='text']");
  const userQuestion = chatInput.value.trim();

  if (!userQuestion) {
    return;
  }

  /* Check if a routine has been generated first */
  if (conversationHistory.length === 0) {
    displayChatMessage(
      "assistant",
      "Please generate a routine first by clicking 'Generate Routine' before asking follow-up questions.",
    );
    return;
  }

  if (!isBeautyRelatedQuestion(userQuestion)) {
    displayChatMessage(
      "assistant",
      "Please ask questions related to your generated routine or beauty topics like skincare, haircare, makeup, fragrance, or grooming.",
    );
    return;
  }

  /* Clear the input field */
  chatInput.value = "";

  /* Display the user's question in the chat window */
  displayChatMessage("user", userQuestion);

  /* Add user's question to conversation history */
  conversationHistory.push({
    role: "user",
    content: userQuestion,
  });

  /* Show thinking indicator while the beauty advisor processes the response */
  const thinkingIndicator = displayThinkingIndicator();

  try {
    /* Get the API key */
    const apiKey =
      typeof OPENAI_API_KEY !== "undefined" ? OPENAI_API_KEY : null;

    if (!apiKey) {
      thinkingIndicator.remove();
      displayChatMessage(
        "assistant",
        "Error: API key not found. Please add your OpenAI API key to secrets.js.",
      );
      return;
    }

    /* Send the full conversation history to OpenAI */
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: conversationHistory,
      }),
    });

    /* Check if the response was successful */
    if (!response.ok) {
      const errorData = await response.json();
      thinkingIndicator.remove();
      displayChatMessage(
        "assistant",
        `Error: ${errorData.error?.message || "Could not get a response. Please try again."}`,
      );
      return;
    }

    /* Parse the response */
    const data = await response.json();
    const assistantResponse = data.choices[0].message.content;

    /* Remove the thinking indicator */
    thinkingIndicator.remove();

    /* Add assistant's response to conversation history */
    conversationHistory.push({
      role: "assistant",
      content: assistantResponse,
    });

    /* Display the assistant's response */
    displayChatMessage("assistant", assistantResponse);
  } catch (error) {
    thinkingIndicator.remove();
    displayChatMessage("assistant", `Error: ${error.message}`);
    console.error("Error getting response:", error);
  }
});
