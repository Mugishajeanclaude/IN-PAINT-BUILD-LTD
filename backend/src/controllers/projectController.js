const mongoose = require('mongoose');
const Project = require('../models/Project');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// The admin form sends materials as a comma-separated string and optional
// fields (dates, budgets) as empty strings. Normalize those to the shapes
// the Project schema expects before creating/updating documents.
function normalizeMaterials(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') {
    const names = value.split(',').map((s) => s.trim()).filter(Boolean);
    return names.map((name) => ({ name }));
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item.trim() ? { name: item.trim() } : null;
        if (item && typeof item === 'object' && item.name) {
          return {
            name: String(item.name).trim(),
            quantity: Number(item.quantity) || 0,
            unit: item.unit ? String(item.unit) : '',
          };
        }
        return null;
      })
      .filter(Boolean);
  }
  return undefined;
}

function normalizeDate(value, field) {
  if (value === undefined || value === null || value === '') return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new ApiError(400, `Invalid ${field}`);
  return date;
}

function normalizeAmount(value, field) {
  if (value === undefined || value === null || value === '') return undefined;
  const amount = Number(value);
  if (Number.isNaN(amount) || amount < 0) throw new ApiError(400, `Invalid ${field}`);
  return amount;
}

function normalizeAssignedTo(value) {
  if (value === undefined || value === null || value === '') return undefined;
  if (!mongoose.isValidObjectId(value)) throw new ApiError(400, 'Invalid assigned technician');
  return value;
}

function normalizeProjectData(body, { partial = false } = {}) {
  const data = {};
  const stringFields = [
    'title', 'description', 'status', 'role', 'clientName', 'clientEmail',
    'clientPhone', 'projectType', 'notes',
  ];
  for (const field of stringFields) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  if (body.photos !== undefined) data.photos = body.photos;
  if (body.published !== undefined) data.published = Boolean(body.published);

  const materials = normalizeMaterials(body.materials);
  if (materials !== undefined) data.materials = materials;

  for (const field of ['estimatedStart', 'actualStart', 'estimatedCompletion', 'actualCompletion']) {
    const value = normalizeDate(body[field], field);
    if (value !== undefined) data[field] = value;
    else if (!partial && body[field] !== undefined) data[field] = null;
  }
  for (const field of ['budgetRWF', 'actualRWF']) {
    const value = normalizeAmount(body[field], field);
    if (value !== undefined) data[field] = value;
  }

  const assignedTo = normalizeAssignedTo(body.assignedTo);
  if (assignedTo !== undefined) data.assignedTo = assignedTo;
  else if (body.assignedTo !== undefined) data.assignedTo = null;

  void partial;
  return data;
}

const listProjects = asyncHandler(async (req, res) => {
  const { status, role, assignedTo, clientEmail, published, q } = req.query;
  const filter = {};
  if (published === 'true') filter.published = true;
  if (clientEmail) filter.clientEmail = String(clientEmail).trim().toLowerCase();

  if (status && ['pending', 'in-progress', 'completed', 'cancelled'].includes(status)) filter.status = status;
  if (role && ['admin', 'technician', 'customer'].includes(role)) filter.role = role;
  if (assignedTo) filter.assignedTo = assignedTo;
  if (q && String(q).trim()) {
    const pattern = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { clientName: pattern }];
  }

  const projects = await Project.find(filter)
    .sort({ createdAt: -1 })
    .populate('assignedTo', 'name email')
    .limit(200);
  res.json({ projects });
});

const getProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id.match(/^[0-9a-fA-F]{24}$/)) throw new ApiError(400, 'Invalid project identifier');

  const project = await Project.findById(id).populate('assignedTo', 'name email');
  if (!project) throw new ApiError(404, 'Project not found');

  res.json({ project });
});

const createProject = asyncHandler(async (req, res) => {
  const data = normalizeProjectData(req.body);
  if (!data.title) throw new ApiError(400, 'Title is required');

  const project = await Project.create({ ...data, createdBy: req.user._id });

  res.status(201).json({ project });
});

const updateProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id.match(/^[0-9a-fA-F]{24}$/)) throw new ApiError(400, 'Invalid project identifier');

  const project = await Project.findById(id);
  if (!project) throw new ApiError(404, 'Project not found');

  const data = normalizeProjectData(req.body, { partial: true });

  // Technicians may only update progress (status + actual amount spent)
  // on projects assigned to them; everything else stays admin-only.
  if (req.user.role === 'technician') {
    if (!project.assignedTo || project.assignedTo.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'This project is not assigned to you');
    }
    if (data.status !== undefined) {
      if (!['pending', 'in-progress', 'completed', 'cancelled'].includes(data.status)) {
        throw new ApiError(400, 'Invalid project status');
      }
      project.status = data.status;
      if (data.status === 'in-progress' && !project.actualStart) project.actualStart = new Date();
      if (data.status === 'completed' && !project.actualCompletion) project.actualCompletion = new Date();
    }
    if (data.actualRWF !== undefined) project.actualRWF = data.actualRWF;
    await project.save();
    return res.json({ project });
  }

  for (const key of Object.keys(data)) {
    project[key] = data[key];
  }

  await project.save();
  res.json({ project });
});

const deleteProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id.match(/^[0-9a-fA-F]{24}$/)) throw new ApiError(400, 'Invalid project identifier');

  const project = await Project.findById(id);
  if (!project) throw new ApiError(404, 'Project not found');

  await project.deleteOne();
  res.json({ message: 'Project deleted' });
});

module.exports = { listProjects, getProject, createProject, updateProject, deleteProject };
