import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { itemsAPI } from "../services/api";
import { useToast } from "../context/ToastContext";
import { CATEGORIES, isImageUrl } from "../utils/itemHelpers";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./ReportItem.css";

const EMPTY_FORM = {
  name: "",
  status: "Lost",
  category: "",
  description: "",
  location: "",
  date: new Date().toISOString().split("T")[0],
  contact: "",
};

function ReportItem() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialEditItem = location.state?.editItem || null;
  const editIdFromQuery = searchParams.get("edit");
  const editId = initialEditItem?._id || editIdFromQuery || null;
  const isEditing = Boolean(editId);

  const [formData, setFormData] = useState(() =>
    initialEditItem
      ? {
          name: initialEditItem.name || "",
          status: initialEditItem.status || "Lost",
          category: initialEditItem.category || "",
          description: initialEditItem.description || "",
          location: initialEditItem.location || "",
          date: initialEditItem.date || "",
          contact: initialEditItem.contact || "",
        }
      : EMPTY_FORM
  );
  const [image, setImage] = useState(initialEditItem?.image || "");
  const [loadingItem, setLoadingItem] = useState(
    Boolean(editIdFromQuery && !initialEditItem)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editIdFromQuery || initialEditItem) return;

    let active = true;
    const fetchItemToEdit = async () => {
      try {
        const data = await itemsAPI.getById(editIdFromQuery);
        if (active) {
          setFormData({
            name: data.name || "",
            status: data.status || "Lost",
            category: data.category || "",
            description: data.description || "",
            location: data.location || "",
            date: data.date || "",
            contact: data.contact || "",
          });
          setImage(data.image || "");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Could not load item for editing.");
        }
      } finally {
        if (active) setLoadingItem(false);
      }
    };

    fetchItemToEdit();
    return () => {
      active = false;
    };
  }, [editIdFromQuery, initialEditItem]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (error) setError("");
  };

  const handleImageChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.type.startsWith("image/")) {
      setError("Please upload a valid image file (JPG, PNG, WebP, etc.).");
      e.target.value = "";
      return;
    }

    if (selectedFile.size > 2 * 1024 * 1024) {
      setError("Image size must be less than 2MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImage(reader.result);
      setError("");
    };
    reader.onerror = () => {
      setError("Failed to read the selected image.");
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleRemoveImage = () => {
    setImage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const payload = {
      name: formData.name.trim(),
      status: formData.status,
      category: formData.category,
      description: formData.description.trim(),
      location: formData.location.trim(),
      date: formData.date,
      contact: formData.contact.trim(),
      image,
    };

    try {
      if (isEditing) {
        await itemsAPI.update(editId, payload);
        showToast("Item report updated!", "success");
        navigate(`/item/${editId}`, { replace: true });
      } else {
        const result = await itemsAPI.create(payload);
        if (result.matchesCount > 0) {
          showToast(
            `Reported! We found ${result.matchesCount} possible matching item${
              result.matchesCount > 1 ? "s" : ""
            }.`,
            "success",
            5000
          );
        } else {
          showToast("Item reported successfully!", "success");
        }
        navigate(result.item?._id ? `/item/${result.item._id}` : "/profile", {
          replace: true,
        });
      }
    } catch (err) {
      setError(
        err.message ||
          `Failed to ${isEditing ? "update" : "report"} item. Please try again.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />

      <section className="report-page">
        <div className="report-container">
          <h1>{isEditing ? "Edit Item Report" : "Report an Item"}</h1>
          <p>
            {isEditing
              ? "Update the details for your reported item."
              : "Help someone find their lost belongings or report what you found."}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          {loadingItem ? (
            <div className="inline-state">
              <div className="spinner" />
              <p>Loading item details...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label htmlFor="item-name">Item Name</label>
              <input
                id="item-name"
                type="text"
                name="name"
                placeholder="e.g., iPhone 13, Blue Backpack"
                value={formData.name}
                onChange={handleChange}
                required
              />

              <div className="form-row">
                <div>
                  <label htmlFor="item-status">Item Status</label>
                  <select
                    id="item-status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    required
                  >
                    <option value="Lost">Lost</option>
                    <option value="Found">Found</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="item-category">Category</label>
                  <select
                    id="item-category"
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Category</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label htmlFor="item-description">Description</label>
              <textarea
                id="item-description"
                name="description"
                placeholder="Describe color, brand, unique marks, or contents..."
                value={formData.description}
                onChange={handleChange}
                required
              />

              <label htmlFor="item-location">Location</label>
              <input
                id="item-location"
                type="text"
                name="location"
                placeholder="Where was it lost or found?"
                value={formData.location}
                onChange={handleChange}
                required
              />

              <div className="form-row">
                <div>
                  <label htmlFor="item-date">Date</label>
                  <input
                    id="item-date"
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="item-contact">Contact Number</label>
                  <input
                    id="item-contact"
                    type="tel"
                    name="contact"
                    placeholder="Enter phone number"
                    value={formData.contact}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <label htmlFor="item-image">Upload Item Image (Optional, max 2MB)</label>
              <input
                id="item-image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
              />

              {image && isImageUrl(image) && (
                <div className="image-preview">
                  <img src={image} alt="Item preview" />
                  <button
                    type="button"
                    className="remove-image-btn"
                    onClick={handleRemoveImage}
                  >
                    Remove Image
                  </button>
                </div>
              )}

              <div className="report-form-actions">
                <button type="submit" disabled={submitting}>
                  {submitting
                    ? isEditing
                      ? "Updating Report..."
                      : "Submitting Report..."
                    : isEditing
                    ? "Update Report"
                    : "Submit Report"}
                </button>
                {isEditing && (
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => navigate(-1)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}

export default ReportItem;
