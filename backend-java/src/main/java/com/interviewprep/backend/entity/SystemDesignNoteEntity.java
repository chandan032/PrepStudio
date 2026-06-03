package com.interviewprep.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "system_design_notes")
public class SystemDesignNoteEntity {

    @Id
    private String id;

    private String userId;

    private String title;

    private String topic;

    @Column(columnDefinition = "LONGTEXT")
    private String content;

    @Column(columnDefinition = "LONGTEXT")
    private String drawing;

    private String createdAt;
    private String updatedAt;

    public SystemDesignNoteEntity() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getDrawing() { return drawing; }
    public void setDrawing(String drawing) { this.drawing = drawing; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
