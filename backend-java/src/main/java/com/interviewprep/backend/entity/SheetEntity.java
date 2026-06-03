package com.interviewprep.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "sheets")
public class SheetEntity {

    @Id
    private String id;

    private String userId;

    @Column(nullable = false)
    private String name;

    private String createdAt;

    public SheetEntity() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
