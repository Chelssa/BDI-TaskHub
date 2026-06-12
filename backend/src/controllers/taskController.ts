import { Response, NextFunction } from 'express';
import prisma from '../config/db';
import { AuthRequest } from '../middleware/authMiddleware';
import { NotFoundError, ForbiddenError } from '../utils/customErrors';

export const createTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { title, description, status, priority, dueDate, userId } = req.body;
    const currentUser = req.user!;

    // Resolve owner ID: standard user is forced to own their tasks. Admins can assign to another user.
    let ownerId = currentUser.id;
    if (currentUser.role === 'ADMIN' && userId) {
      // Check if the assigned user exists
      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
      });
      if (!targetUser) {
        throw new NotFoundError('Assigned user not found');
      }
      ownerId = userId;
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status,
        priority,
        dueDate,
        userId: ownerId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(201).json({
      status: 'success',
      message: 'Task created successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const currentUser = req.user!;
    const { status, priority, search, userId } = req.query;

    // Build filter criteria
    const whereClause: any = {};

    // Standard user can only view their own tasks. Admin can view all or filter by specific user.
    if (currentUser.role === 'ADMIN') {
      if (userId) {
        whereClause.userId = String(userId);
      }
    } else {
      whereClause.userId = currentUser.id;
    }

    // Apply status filter
    if (status) {
      whereClause.status = String(status);
    }

    // Apply priority filter
    if (priority) {
      whereClause.priority = String(priority);
    }

    // Apply search filter (contains title or description)
    if (search) {
      whereClause.OR = [
        { title: { contains: String(search) } },
        { description: { contains: String(search) } },
      ];
    }

    const tasks = await prisma.task.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      results: tasks.length,
      data: { tasks },
    });
  } catch (error) {
    next(error);
  }
};

export const getTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    // Authorization check: User must own the task or be an ADMIN
    if (currentUser.role !== 'ADMIN' && task.userId !== currentUser.id) {
      throw new ForbiddenError('You do not have permission to view this task');
    }

    res.status(200).json({
      status: 'success',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, dueDate, userId } = req.body;
    const currentUser = req.user!;

    // Find task
    const task = await prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    // Auth check: User must own the task or be an ADMIN
    if (currentUser.role !== 'ADMIN' && task.userId !== currentUser.id) {
      throw new ForbiddenError('You do not have permission to modify this task');
    }

    const updateData: any = {
      title,
      description,
      status,
      priority,
      dueDate,
    };

    // Admins can re-assign task to another user
    if (currentUser.role === 'ADMIN' && userId) {
      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
      });
      if (!targetUser) {
        throw new NotFoundError('Assigned user not found');
      }
      updateData.userId = userId;
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Task updated successfully',
      data: { task: updatedTask },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    const task = await prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundError('Task not found');
    }

    // Auth check: User must own the task or be an ADMIN
    if (currentUser.role !== 'ADMIN' && task.userId !== currentUser.id) {
      throw new ForbiddenError('You do not have permission to delete this task');
    }

    await prisma.task.delete({
      where: { id },
    });

    res.status(200).json({
      status: 'success',
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
